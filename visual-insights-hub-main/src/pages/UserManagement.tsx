import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuthContext } from '@/contexts/AuthContext';
import { AppLayout } from '@/components/AppLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { toast } from '@/hooks/use-toast';
import { Plus, Loader2, Shield, User, Trash2, Settings2, Target, FileText, LayoutDashboard, Package, KeyRound, Eye, EyeOff, RotateCcw, Users, UserX } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { format } from 'date-fns';
import { z } from 'zod';
import { AppRole } from '@/hooks/useAuth';
import { useUserPageAccess, useUpdatePageAccess, useInitializePageAccess, PageName } from '@/hooks/usePageAccess';
import { cn } from '@/lib/utils';

const newUserSchema = z.object({
  email: z.string().trim().email({ message: 'Invalid email address' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters' }),
  fullName: z.string().trim().min(1, { message: 'Full name is required' }),
});

interface UserProfile {
  id: string;
  user_id: string;
  email: string;
  full_name: string | null;
  is_enabled: boolean;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

interface UserRole {
  user_id: string;
  role: AppRole;
}

interface UserWithRoles extends UserProfile {
  roles: AppRole[];
}

const AVAILABLE_ROLES: { value: AppRole; label: string; icon: React.ReactNode; color: string }[] = [
  { value: 'admin', label: 'Admin', icon: <Shield className="h-3 w-3" />, color: 'bg-destructive/10 text-destructive border-destructive/20' },
  { value: 'sales', label: 'Sales', icon: <Target className="h-3 w-3" />, color: 'bg-primary/10 text-primary border-primary/20' },
  { value: 'project_manager', label: 'Project Manager', icon: <Package className="h-3 w-3" />, color: 'bg-warning/10 text-warning border-warning/20' },
  { value: 'user', label: 'User', icon: <User className="h-3 w-3" />, color: 'bg-secondary text-secondary-foreground' },
];

const PAGE_ACCESS_OPTIONS: { name: PageName; label: string; icon: React.ReactNode }[] = [
  { name: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { name: 'opportunities', label: 'Opportunities', icon: <Target className="h-4 w-4" /> },
  { name: 'invoices', label: 'Invoices', icon: <FileText className="h-4 w-4" /> },
  { name: 'delivery', label: 'Delivery', icon: <Package className="h-4 w-4" /> },
];

function UserAccessDialog({ user, open, onClose }: { user: UserWithRoles | null; open: boolean; onClose: () => void }) {
  const { data: pageAccess, isLoading } = useUserPageAccess(user?.user_id || '');
  const updatePageAccess = useUpdatePageAccess();

  const hasAccess = (pageName: PageName) => {
    if (!pageAccess) return false;
    const access = pageAccess.find(p => p.page_name === pageName);
    return access?.has_access ?? false;
  };

  const handleToggleAccess = async (pageName: PageName, currentAccess: boolean) => {
    if (!user) return;
    await updatePageAccess.mutateAsync({
      userId: user.user_id,
      pageName,
      hasAccess: !currentAccess,
    });
  };

  if (!user) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings2 className="h-5 w-5" />
            Page Access Settings
          </DialogTitle>
          <DialogDescription>
            Configure which pages {user.full_name || user.email} can access
          </DialogDescription>
        </DialogHeader>
        
        <div className="py-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : (
            <div className="space-y-4">
              {PAGE_ACCESS_OPTIONS.map((page) => {
                const access = hasAccess(page.name);
                return (
                  <div
                    key={page.name}
                    className={cn(
                      "flex items-center justify-between p-3 rounded-lg border transition-colors",
                      access ? "bg-primary/5 border-primary/20" : "bg-muted/30 border-transparent"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "p-2 rounded-md",
                        access ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                      )}>
                        {page.icon}
                      </div>
                      <span className="font-medium">{page.label}</span>
                    </div>
                    <Switch
                      checked={access}
                      onCheckedChange={() => handleToggleAccess(page.name, access)}
                      disabled={updatePageAccess.isPending}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const resetPasswordSchema = z.object({
  newPassword: z.string().min(6, { message: 'Password must be at least 6 characters' }).max(72, { message: 'Password must be less than 72 characters' }),
  confirmPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
});

function ResetPasswordDialog({ user, open, onClose }: { user: UserWithRoles | null; open: boolean; onClose: () => void }) {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);

  const handleClose = () => {
    setNewPassword('');
    setConfirmPassword('');
    setShowNew(false);
    setShowConfirm(false);
    setErrors({});
    onClose();
  };

  const handleSave = async () => {
    setErrors({});
    if (!user) return;
    const result = resetPasswordSchema.safeParse({ newPassword, confirmPassword });
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.errors.forEach(err => {
        if (err.path[0]) fieldErrors[err.path[0] as string] = err.message;
      });
      setErrors(fieldErrors);
      return;
    }

    setIsSaving(true);
    try {
      const { data, error } = await supabase.functions.invoke('admin-reset-password', {
        body: { userId: user.user_id, newPassword },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      toast({ title: 'Success', description: `Password reset for ${user.full_name || user.email}` });
      handleClose();
    } catch (err: any) {
      toast({
        title: 'Error',
        description: err.message || 'Failed to reset password',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (!user) return null;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <KeyRound className="h-5 w-5" />
            Reset Password
          </DialogTitle>
          <DialogDescription>
            Set a new password for {user.full_name || user.email}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>New Password</Label>
            <div className="relative">
              <Input
                type={showNew ? 'text' : 'password'}
                placeholder="••••••••"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowNew((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                tabIndex={-1}
                aria-label={showNew ? 'Hide password' : 'Show password'}
              >
                {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.newPassword && (
              <p className="text-sm text-destructive">{errors.newPassword}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label>Confirm New Password</Label>
            <div className="relative">
              <Input
                type={showConfirm ? 'text' : 'password'}
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                tabIndex={-1}
                aria-label={showConfirm ? 'Hide password' : 'Show password'}
              >
                {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.confirmPassword && (
              <p className="text-sm text-destructive">{errors.confirmPassword}</p>
            )}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={handleClose} disabled={isSaving}>Cancel</Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function UserManagement() {
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuthContext();
  const initializePageAccess = useInitializePageAccess();
  
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [accessDialogUser, setAccessDialogUser] = useState<UserWithRoles | null>(null);
  const [resetPasswordUser, setResetPasswordUser] = useState<UserWithRoles | null>(null);
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newFullName, setNewFullName] = useState('');
  const [newRole, setNewRole] = useState<AppRole>('sales');
  const [isCreating, setIsCreating] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { data: users, isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (profilesError) throw profilesError;

      const { data: roles, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id, role');

      if (rolesError) throw rolesError;

      return (profiles as UserProfile[]).map(profile => ({
        ...profile,
        roles: (roles as UserRole[])
          .filter(r => r.user_id === profile.user_id)
          .map(r => r.role),
      })) as UserWithRoles[];
    },
  });

  const updateUserStatus = useMutation({
    mutationFn: async ({ userId, isEnabled }: { userId: string; isEnabled: boolean }) => {
      const { error } = await supabase
        .from('profiles')
        .update({ is_enabled: isEnabled })
        .eq('user_id', userId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast({
        title: 'Success',
        description: 'User status updated successfully',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update user status',
        variant: 'destructive',
      });
    },
  });

  const updateUserRole = useMutation({
    mutationFn: async ({ userId, newRole, currentRoles }: { userId: string; newRole: AppRole; currentRoles: AppRole[] }) => {
      // Remove all non-user roles first (keep 'user' as base role)
      const rolesToRemove = currentRoles.filter(r => r !== 'user');
      for (const role of rolesToRemove) {
        await supabase
          .from('user_roles')
          .delete()
          .eq('user_id', userId)
          .eq('role', role);
      }

      // Add the new role if it's not 'user'
      if (newRole !== 'user') {
        const { error } = await supabase
          .from('user_roles')
          .insert({ user_id: userId, role: newRole });
        if (error && !error.message.includes('duplicate')) throw error;
      }

      // Initialize page access based on new role
      await supabase.rpc('initialize_page_access_for_user', {
        _user_id: userId,
        _role: newRole,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['user-page-access'] });
      queryClient.invalidateQueries({ queryKey: ['page-access'] });
      toast({
        title: 'Success',
        description: 'User role updated successfully',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update user role',
        variant: 'destructive',
      });
    },
  });

  const deleteUser = useMutation({
    mutationFn: async (userId: string) => {
      // Soft delete: mark as deleted and disabled, keep auth + profile rows for revoke
      const { error } = await supabase
        .from('profiles')
        .update({ deleted_at: new Date().toISOString(), is_enabled: false })
        .eq('user_id', userId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast({
        title: 'User deleted',
        description: 'User moved to deleted list. You can revoke them anytime.',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete user',
        variant: 'destructive',
      });
    },
  });

  const revokeUser = useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase
        .from('profiles')
        .update({ deleted_at: null, is_enabled: true })
        .eq('user_id', userId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast({
        title: 'User restored',
        description: 'User has been revoked back to active.',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to restore user',
        variant: 'destructive',
      });
    },
  });

  const handleCreateUser = async () => {
    setErrors({});
    
    const result = newUserSchema.safeParse({
      email: newEmail,
      password: newPassword,
      fullName: newFullName,
    });
    
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.errors.forEach(err => {
        if (err.path[0]) {
          fieldErrors[err.path[0] as string] = err.message;
        }
      });
      setErrors(fieldErrors);
      return;
    }

    setIsCreating(true);
    
    try {
      const { data, error } = await supabase.auth.signUp({
        email: newEmail,
        password: newPassword,
        options: {
          emailRedirectTo: `${window.location.origin}/`,
          data: {
            full_name: newFullName,
          },
        },
      });

      if (error) throw error;

      if (data.user) {
        // Wait for the trigger to create profile and default role
        await new Promise(resolve => setTimeout(resolve, 1500));

        // Assign the selected role
        if (newRole !== 'user') {
          await supabase
            .from('user_roles')
            .insert({ user_id: data.user.id, role: newRole });
        }

        // Initialize page access based on role
        await initializePageAccess.mutateAsync({
          userId: data.user.id,
          role: newRole,
        });
      }

      toast({
        title: 'Success',
        description: 'User created successfully',
      });
      
      setIsAddDialogOpen(false);
      setNewEmail('');
      setNewPassword('');
      setNewFullName('');
      setNewRole('sales');
      queryClient.invalidateQueries({ queryKey: ['users'] });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create user',
        variant: 'destructive',
      });
    } finally {
      setIsCreating(false);
    }
  };

  const getPrimaryRole = (roles: AppRole[]): AppRole => {
    if (roles.includes('admin')) return 'admin';
    if (roles.includes('project_manager')) return 'project_manager';
    if (roles.includes('sales')) return 'sales';
    return 'user';
  };

  const getRoleBadge = (roles: AppRole[]) => {
    const primaryRole = getPrimaryRole(roles);
    const roleConfig = AVAILABLE_ROLES.find(r => r.value === primaryRole);
    if (!roleConfig) return null;
    
    return (
      <Badge variant="outline" className={cn("gap-1", roleConfig.color)}>
        {roleConfig.icon}
        {roleConfig.label}
      </Badge>
    );
  };

  if (isLoading) {
    return (
      <AppLayout title="Users" description="Manage users">
        <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
          <div className="flex flex-col items-center gap-4 animate-pulse">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
            <p className="text-muted-foreground">Loading users...</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Users" description="Manage users, roles, and page access">
      <div className="p-6 space-y-6">
        <Card className="animate-fade-in">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>User Management</CardTitle>
              <CardDescription>
                Create users, assign roles, and configure page access permissions
              </CardDescription>
            </div>
            <Button onClick={() => setIsAddDialogOpen(true)} className="gap-2">
              <Plus className="h-4 w-4" />
              Add User
            </Button>
          </CardHeader>
          <CardContent>
            {(() => {
              const activeUsers = (users ?? []).filter(u => !u.deleted_at);
              const deletedUsers = (users ?? []).filter(u => !!u.deleted_at);
              return (
                <Tabs defaultValue="active" className="w-full">
                  <TabsList className="mb-4">
                    <TabsTrigger value="active" className="gap-2">
                      <Users className="h-4 w-4" />
                      Active Users
                      <Badge variant="secondary" className="ml-1">{activeUsers.length}</Badge>
                    </TabsTrigger>
                    <TabsTrigger value="deleted" className="gap-2">
                      <UserX className="h-4 w-4" />
                      Deleted Users
                      <Badge variant="secondary" className="ml-1">{deletedUsers.length}</Badge>
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="active" className="mt-0">
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Email</TableHead>
                            <TableHead>Role</TableHead>
                            <TableHead className="text-center">Enabled</TableHead>
                            <TableHead className="text-center">Page Access</TableHead>
                            <TableHead className="text-center">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {activeUsers.length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={6} className="text-center text-muted-foreground py-12">
                                <User className="h-12 w-12 mx-auto mb-4 opacity-30" />
                                No active users found
                              </TableCell>
                            </TableRow>
                          ) : (
                            activeUsers.map((user, index) => {
                              const isCurrentUser = user.user_id === currentUser?.id;
                              const primaryRole = getPrimaryRole(user.roles);
                              return (
                                <TableRow
                                  key={user.id}
                                  className="animate-fade-in"
                                  style={{ animationDelay: `${index * 50}ms` }}
                                >
                                  <TableCell className="font-medium">
                                    <div className="flex items-center gap-2">
                                      {user.full_name || 'N/A'}
                                      {isCurrentUser && (
                                        <Badge variant="outline" className="text-xs">You</Badge>
                                      )}
                                    </div>
                                  </TableCell>
                                  <TableCell className="text-muted-foreground">{user.email}</TableCell>
                                  <TableCell>
                                    {isCurrentUser ? (
                                      getRoleBadge(user.roles)
                                    ) : (
                                      <Select
                                        value={primaryRole}
                                        onValueChange={(value: AppRole) =>
                                          updateUserRole.mutate({
                                            userId: user.user_id,
                                            newRole: value,
                                            currentRoles: user.roles,
                                          })
                                        }
                                        disabled={updateUserRole.isPending}
                                      >
                                        <SelectTrigger className="w-[160px]">
                                          <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                          {AVAILABLE_ROLES.map((role) => (
                                            <SelectItem key={role.value} value={role.value}>
                                              <div className="flex items-center gap-2">
                                                {role.icon}
                                                {role.label}
                                              </div>
                                            </SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                    )}
                                  </TableCell>
                                  <TableCell className="text-center">
                                    <Switch
                                      checked={user.is_enabled}
                                      onCheckedChange={(checked) =>
                                        updateUserStatus.mutate({ userId: user.user_id, isEnabled: checked })
                                      }
                                      disabled={isCurrentUser}
                                    />
                                  </TableCell>
                                  <TableCell className="text-center">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => setAccessDialogUser(user)}
                                      disabled={isCurrentUser}
                                      className="gap-1"
                                    >
                                      <Settings2 className="h-3.5 w-3.5" />
                                      Configure
                                    </Button>
                                  </TableCell>
                                  <TableCell className="text-center">
                                    {!isCurrentUser && (
                                      <div className="flex items-center justify-center gap-1">
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          onClick={() => setResetPasswordUser(user)}
                                          className="text-primary hover:text-primary hover:bg-primary/10"
                                          title="Reset password"
                                        >
                                          <KeyRound className="h-4 w-4" />
                                        </Button>
                                        <AlertDialog>
                                          <AlertDialogTrigger asChild>
                                            <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive hover:bg-destructive/10" title="Delete user">
                                              <Trash2 className="h-4 w-4" />
                                            </Button>
                                          </AlertDialogTrigger>
                                          <AlertDialogContent>
                                            <AlertDialogHeader>
                                              <AlertDialogTitle>Delete User</AlertDialogTitle>
                                              <AlertDialogDescription>
                                                Are you sure you want to delete {user.full_name || user.email}? They will be moved to the Deleted Users list and can be revoked later.
                                              </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                                              <AlertDialogAction
                                                onClick={() => deleteUser.mutate(user.user_id)}
                                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                              >
                                                Delete
                                              </AlertDialogAction>
                                            </AlertDialogFooter>
                                          </AlertDialogContent>
                                        </AlertDialog>
                                      </div>
                                    )}
                                  </TableCell>
                                </TableRow>
                              );
                            })
                          )}
                        </TableBody>
                      </Table>
                    </div>
                  </TabsContent>

                  <TabsContent value="deleted" className="mt-0">
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Email</TableHead>
                            <TableHead>Previous Role</TableHead>
                            <TableHead>Deleted On</TableHead>
                            <TableHead className="text-center">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {deletedUsers.length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={5} className="text-center text-muted-foreground py-12">
                                <UserX className="h-12 w-12 mx-auto mb-4 opacity-30" />
                                No deleted users
                              </TableCell>
                            </TableRow>
                          ) : (
                            deletedUsers.map((user, index) => (
                              <TableRow
                                key={user.id}
                                className="animate-fade-in opacity-90"
                                style={{ animationDelay: `${index * 50}ms` }}
                              >
                                <TableCell className="font-medium">{user.full_name || 'N/A'}</TableCell>
                                <TableCell className="text-muted-foreground">{user.email}</TableCell>
                                <TableCell>{getRoleBadge(user.roles)}</TableCell>
                                <TableCell className="text-muted-foreground text-sm">
                                  {user.deleted_at ? format(new Date(user.deleted_at), 'PP p') : '—'}
                                </TableCell>
                                <TableCell className="text-center">
                                  <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        className="gap-1 text-primary border-primary/30 hover:bg-primary/10 hover:text-primary"
                                      >
                                        <RotateCcw className="h-3.5 w-3.5" />
                                        Revoke
                                      </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                      <AlertDialogHeader>
                                        <AlertDialogTitle>Revoke User</AlertDialogTitle>
                                        <AlertDialogDescription>
                                          Restore {user.full_name || user.email} as an active user? They will be re-enabled and able to sign in again.
                                        </AlertDialogDescription>
                                      </AlertDialogHeader>
                                      <AlertDialogFooter>
                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                        <AlertDialogAction
                                          onClick={() => revokeUser.mutate(user.user_id)}
                                        >
                                          Revoke
                                        </AlertDialogAction>
                                      </AlertDialogFooter>
                                    </AlertDialogContent>
                                  </AlertDialog>
                                </TableCell>
                              </TableRow>
                            ))
                          )}
                        </TableBody>
                      </Table>
                    </div>
                  </TabsContent>
                </Tabs>
              );
            })()}
          </CardContent>
        </Card>

        {/* Role Legend */}
        <Card className="animate-fade-in" style={{ animationDelay: '200ms' }}>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Role Permissions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <div className="p-3 rounded-lg border bg-destructive/5 border-destructive/20">
                <div className="flex items-center gap-2 mb-2">
                  <Shield className="h-4 w-4 text-destructive" />
                  <span className="font-medium">Admin</span>
                </div>
                <p className="text-xs text-muted-foreground">Full access to all pages including user management</p>
              </div>
              <div className="p-3 rounded-lg border bg-primary/5 border-primary/20">
                <div className="flex items-center gap-2 mb-2">
                  <Target className="h-4 w-4 text-primary" />
                  <span className="font-medium">Sales</span>
                </div>
                <p className="text-xs text-muted-foreground">Access to Dashboard, Opportunities, and Invoices</p>
              </div>
              <div className="p-3 rounded-lg border bg-warning/5 border-warning/20">
                <div className="flex items-center gap-2 mb-2">
                  <Package className="h-4 w-4 text-warning" />
                  <span className="font-medium">Project Manager</span>
                </div>
                <p className="text-xs text-muted-foreground">Access to Delivery page only</p>
              </div>
              <div className="p-3 rounded-lg border bg-muted">
                <div className="flex items-center gap-2 mb-2">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">User</span>
                </div>
                <p className="text-xs text-muted-foreground">No default access - configure manually</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Add User Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add New User</DialogTitle>
            <DialogDescription>
              Create a new user account and assign their role
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Full Name</Label>
              <Input
                placeholder="John Doe"
                value={newFullName}
                onChange={(e) => setNewFullName(e.target.value)}
              />
              {errors.fullName && (
                <p className="text-sm text-destructive">{errors.fullName}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input
                type="email"
                placeholder="user@example.com"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
              />
              {errors.email && (
                <p className="text-sm text-destructive">{errors.email}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Password</Label>
              <Input
                type="password"
                placeholder="••••••••"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              {errors.password && (
                <p className="text-sm text-destructive">{errors.password}</p>
              )}
            </div>
            <Separator />
            <div className="space-y-2">
              <Label>Role</Label>
              <Select value={newRole} onValueChange={(v: AppRole) => setNewRole(v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {AVAILABLE_ROLES.map((role) => (
                    <SelectItem key={role.value} value={role.value}>
                      <div className="flex items-center gap-2">
                        {role.icon}
                        {role.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Page access will be configured based on the selected role
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateUser} disabled={isCreating}>
              {isCreating && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Create User
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Page Access Dialog */}
      <UserAccessDialog
        user={accessDialogUser}
        open={!!accessDialogUser}
        onClose={() => setAccessDialogUser(null)}
      />

      {/* Reset Password Dialog */}
      <ResetPasswordDialog
        user={resetPasswordUser}
        open={!!resetPasswordUser}
        onClose={() => setResetPasswordUser(null)}
      />
    </AppLayout>
  );
}

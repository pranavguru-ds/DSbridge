import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface ReminderEmailRequest {
  email: string;
  dealName: string;
  stage: string;
  contactName: string;
  amount?: number;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify authentication
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      console.error("No authorization header provided");
      return new Response(
        JSON.stringify({ error: "Unauthorized - No authorization header" }),
        {
          status: 401,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    // Create Supabase client with user's auth context
    const supabaseClient = createClient(
      SUPABASE_URL ?? "",
      SUPABASE_ANON_KEY ?? "",
      {
        global: {
          headers: { Authorization: authHeader },
        },
      }
    );

    // Verify the user is authenticated
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    if (authError || !user) {
      console.error("Authentication failed:", authError?.message);
      return new Response(
        JSON.stringify({ error: "Unauthorized - Invalid token" }),
        {
          status: 401,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    console.log(`Authenticated user: ${user.id}`);

    // Check if user has admin or sales role using the has_role function
    const { data: hasAdminRole } = await supabaseClient.rpc('has_role', {
      _user_id: user.id,
      _role: 'admin'
    });

    const { data: hasSalesRole } = await supabaseClient.rpc('has_role', {
      _user_id: user.id,
      _role: 'sales'
    });

    if (!hasAdminRole && !hasSalesRole) {
      console.error(`User ${user.id} does not have required role (admin or sales)`);
      return new Response(
        JSON.stringify({ error: "Forbidden - Insufficient permissions" }),
        {
          status: 403,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    console.log(`User ${user.id} authorized with role: ${hasAdminRole ? 'admin' : 'sales'}`);

    const { email, dealName, stage, contactName, amount }: ReminderEmailRequest = await req.json();

    console.log(`Sending reminder email to ${email} for deal: ${dealName}`);

    if (!email) {
      console.log("No partner relations email provided, skipping...");
      return new Response(
        JSON.stringify({ message: "No email provided, reminder skipped" }),
        {
          status: 200,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    const formattedAmount = amount 
      ? new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(amount)
      : 'Not specified';

    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h1 style="color: #333; border-bottom: 2px solid #84cc16; padding-bottom: 10px;">
          Opportunity Reminder
        </h1>
        
        <p style="color: #666; font-size: 16px;">
          This is your weekly reminder for the following opportunity that is currently in <strong>${stage}</strong> stage:
        </p>
        
        <div style="background-color: #f8fafc; border-radius: 8px; padding: 20px; margin: 20px 0;">
          <h2 style="color: #1a1a1a; margin-top: 0;">${dealName}</h2>
          
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0; color: #666;">Stage:</td>
              <td style="padding: 8px 0; color: #1a1a1a; font-weight: bold;">${stage}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #666;">Contact:</td>
              <td style="padding: 8px 0; color: #1a1a1a;">${contactName}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #666;">Amount:</td>
              <td style="padding: 8px 0; color: #1a1a1a;">${formattedAmount}</td>
            </tr>
          </table>
        </div>
        
        <p style="color: #666; font-size: 14px;">
          Please follow up on this opportunity to ensure progress.
        </p>
        
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        
        <p style="color: #999; font-size: 12px;">
          This is an automated reminder from DataSwitch CRM.
        </p>
      </div>
    `;

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: "DataSwitch CRM <onboarding@resend.dev>",
        to: [email],
        subject: `Weekly Reminder: ${dealName} - ${stage}`,
        html: emailHtml,
      }),
    });

    const data = await res.json();
    console.log("Email sent successfully:", data);

    if (!res.ok) {
      throw new Error(data.message || "Failed to send email");
    }

    return new Response(JSON.stringify(data), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders,
      },
    });
  } catch (error: any) {
    console.error("Error in send-reminder-email function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);

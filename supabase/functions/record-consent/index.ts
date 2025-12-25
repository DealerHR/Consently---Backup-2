import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

interface ConsentRequestData {
  full_name_aadhar: string
  aadhar_card_number: string
  mobile_number_aadhar: string
  employee_id: string
  dealership_name: string
  dealership_city: string
  omnicard_registered: boolean
  consent_given: boolean
  incentive_terms_consent_given: boolean
  terms_version: string
  user_agent: string
  consent_timestamp: string
  signature_data?: string
}

Deno.serve(async (req: Request) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    })
  }

  try {
    // Only allow POST requests
    if (req.method !== 'POST') {
      return new Response(
        JSON.stringify({ message: 'Method not allowed' }),
        {
          status: 405,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      )
    }

    // Get the request body
    const requestData: ConsentRequestData = await req.json()

    // Validate required fields
    const requiredFields = [
      'full_name_aadhar',
      'aadhar_card_number', 
      'mobile_number_aadhar',
      'employee_id',
      'dealership_name',
      'dealership_city',
      'consent_given',
      'incentive_terms_consent_given'
    ]

    for (const field of requiredFields) {
      if (!requestData[field as keyof ConsentRequestData]) {
        return new Response(
          JSON.stringify({ message: `Missing required field: ${field}` }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        )
      }
    }

    // Validate that both consents are true
    if (!requestData.consent_given || !requestData.incentive_terms_consent_given) {
      return new Response(
        JSON.stringify({ message: 'Both data collection and incentive program consents must be provided' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      )
    }

    // Extract IP address from request headers
    const forwardedFor = req.headers.get('x-forwarded-for')
    const realIp = req.headers.get('x-real-ip')
    const cfConnectingIp = req.headers.get('cf-connecting-ip')
    
    // Use the first available IP address, prioritizing x-forwarded-for
    let ipAddress = forwardedFor?.split(',')[0]?.trim() || realIp || cfConnectingIp || 'unknown'

    // Create Supabase client with service role key to bypass RLS
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Handle signature upload if provided
    let signatureImageUrl = null
    if (requestData.signature_data) {
      try {
        console.log('Processing signature data...')
        
        // Extract base64 data (remove data:image/png;base64, prefix)
        const base64Data = requestData.signature_data.split(',')[1]
        
        // Convert base64 to Uint8Array
        const binaryString = atob(base64Data)
        const imageBuffer = new Uint8Array(binaryString.length)
        for (let i = 0; i < binaryString.length; i++) {
          imageBuffer[i] = binaryString.charCodeAt(i)
        }
        
        // Generate unique filename
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
        const filename = `signature-${timestamp}-${crypto.randomUUID()}.png`
        
        console.log('Uploading signature to storage:', filename)
        
        // Upload to Supabase Storage
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('signatures')
          .upload(filename, imageBuffer, {
            contentType: 'image/png',
            cacheControl: '3600'
          })
        
        if (uploadError) {
          console.error('Storage upload error:', uploadError)
          // Continue without signature if upload fails
        } else {
          console.log('Signature uploaded successfully:', uploadData)
          
          // Get public URL
          const { data: publicUrlData } = supabase.storage
            .from('signatures')
            .getPublicUrl(filename)
          
          signatureImageUrl = publicUrlData.publicUrl
          console.log('Signature public URL:', signatureImageUrl)
        }
      } catch (signatureError) {
        console.error('Error processing signature:', signatureError)
        // Continue without signature if processing fails
      }
    }

    // Prepare the consent record with captured IP address
    const consentRecord = {
      full_name_aadhar: requestData.full_name_aadhar,
      aadhar_card_number: requestData.aadhar_card_number,
      mobile_number_aadhar: requestData.mobile_number_aadhar,
      employee_id: requestData.employee_id,
      dealership_name: requestData.dealership_name,
      dealership_city: requestData.dealership_city,
      omnicard_registered: requestData.omnicard_registered,
      consent_given: requestData.consent_given,
      incentive_terms_consent_given: requestData.incentive_terms_consent_given,
      terms_version: requestData.terms_version || 'v1.0',
      ip_address: ipAddress,
      user_agent: requestData.user_agent,
      consent_timestamp: requestData.consent_timestamp,
      signature_image_url: signatureImageUrl,
    }

    // Insert the consent record into the database
    const { data, error } = await supabase
      .from('consent_records')
      .insert(consentRecord)
      .select()

    if (error) {
      console.error('Database error:', error)
      return new Response(
        JSON.stringify({ 
          message: 'Failed to record consent in database',
          error: error.message 
        }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      )
    }

    // Return success response
    return new Response(
      JSON.stringify({ 
        message: 'Consent recorded successfully',
        id: data[0]?.id,
        ip_address: ipAddress,
        timestamp: consentRecord.consent_timestamp
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    )

  } catch (error) {
    console.error('Edge function error:', error)
    return new Response(
      JSON.stringify({ 
        message: 'Internal server error',
        error: error instanceof Error ? error.message : 'Unknown error'
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    )
  }
})
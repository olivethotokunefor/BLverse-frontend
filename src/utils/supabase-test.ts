export const testSupabaseConnection = async () => {
  console.log('🔍 Starting comprehensive Supabase connection test...');
  
  // Test 1: Basic connectivity
  try {
    console.log('📡 Test 1: Basic connectivity check...');
    const response = await fetch('https://ffgetervrvdigfczoarb.supabase.co/rest/v1/', {
      headers: {
        'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZmZ2V0ZXJ2cnZkaWdmY3pvYXJiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjMxNDcyOTUsImV4cCI6MjA3ODcyMzI5NX0.Eqf67YXIQi3W_l4iuq9wPiCgmeOJI9xq3-h0Zv9vxHA',
        'Content-Type': 'application/json'
      }
    });
    
    console.log('📤 Basic connectivity response:', response.status, response.statusText);
    
    if (!response.ok) {
      console.error('❌ Basic connectivity failed');
      return false;
    }
  } catch (error) {
    console.error('❌ Basic connectivity error:', error);
    return false;
  }
  
  // Test 2: Test direct REST API call to profiles table
  try {
    console.log('📊 Test 2: Testing direct REST API to profiles table...');
    
    const restUrl = 'https://ffgetervrvdigfczoarb.supabase.co/rest/v1/profiles?select=id,username&limit=1';
    const response = await fetch(restUrl, {
      headers: {
        'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZmZ2V0ZXJ2cnZkaWdmY3pvYXJiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjMxNDcyOTUsImV4cCI6MjA3ODcyMzI5NX0.Eqf67YXIQi3W_l4iuq9wPiCgmeOJI9xq3-h0Zv9vxHA',
        'Content-Type': 'application/json',
        'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZmZ2V0ZXJ2cnZkaWdmY3pvYXJiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjMxNDcyOTUsImV4cCI6MjA3ODcyMzI5NX0.Eqf67YXIQi3W_l4iuq9wPiCgmeOJI9xq3-h0Zv9vxHA'
      }
    });
    
    console.log('📤 REST API response status:', response.status);
    
    if (response.ok) {
      const data = await response.json();
      console.log('📤 REST API response data:', data);
      return true;
    } else {
      const errorText = await response.text();
      console.error('❌ REST API error:', response.status, errorText);
      return false;
    }
  } catch (error) {
    console.error('❌ REST API error:', error);
    return false;
  }
};

export const checkEnvironmentVariables = () => {
  console.log('🔧 Checking environment variables...');
  
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
  
  console.log('📤 Environment variables:', {
    url: url ? 'SET' : 'MISSING',
    key: key ? 'SET' : 'MISSING',
    urlLength: url?.length,
    keyLength: key?.length
  });
  
  if (!url || !key) {
    console.error('❌ Missing environment variables');
    return false;
  }
  
  return true;
};

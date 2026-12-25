export const environment = {
  production: true,
  appName: 'LoyalLoop',
  appUrl: 'https://mohdzaid7860.github.io/loyalloop',
  /**
   * Public Supabase credentials for production.
   * Connected to isolated project: loyalloop (ap-south-1)
   * Update appUrl once you deploy to Vercel / Netlify / Cloudflare Pages.
   * NEVER put your service_role key in frontend code.
   */
  supabase: {
    url: 'https://lhevzgfcejennpebpwiv.supabase.co',
    anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxoZXZ6Z2ZjZWplbm5wZWJwd2l2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgxOTcyMzEsImV4cCI6MjExMzc3MzIzMX0.YwqhrTY-BPIH_ew2_feUP9OLYVo7_Vep4cNBOtP9IYs'
  },
  features: {
    useEdgeFunctions: false
  }
};

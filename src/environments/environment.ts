export const environment = {
  production: false,
  appName: 'LoyalLoop',
  appUrl: 'http://localhost:4200',
  /**
   * Public Supabase credentials (safe to expose in browser).
   * Connected to isolated project: loyalloop (ap-south-1)
   *
   * NEVER put your service_role key in any frontend file.
   */
  supabase: {
    url: 'https://lhevzgfcejennpebpwiv.supabase.co',
    anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxoZXZ6Z2ZjZWplbm5wZWJwd2l2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgxOTcyMzEsImV4cCI6MjExMzc3MzIzMX0.YwqhrTY-BPIH_ew2_feUP9OLYVo7_Vep4cNBOtP9IYs'
  },
  features: {
    useEdgeFunctions: false
  }
};

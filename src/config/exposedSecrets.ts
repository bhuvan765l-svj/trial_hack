// INTENTIONAL VULNERABILITY FOR TESTING:
// Hardcoded synthetic/dummy API keys & internal secrets exposed in client bundle.
// All values below are strictly fake test strings for scanner/auditor validation.

export const EXPOSED_CLIENT_SECRETS = {
  stripePublishableKey: 'pk_test_FAKE_DEMO_STRIPE_PUBLISHABLE_00001111',
  stripeSecretKeyOops: 'sk_test_FAKE_DEMO_STRIPE_SECRET_IN_FRONTEND_99998888',
  googleMapsApiKey: 'AIzaSyFAKE_TEST_GMAPS_KEY_FOR_SCANNER_ONLY_12345',
  awsAccessKeyId: 'AKIAIOSFODNN7EXAMPLE',
  awsSecretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
  githubPatDummy: 'ghp_FAKE00000000000000000000000000TESTKEY',
  internalAdminBearer: 'Bearer demo_exposed_admin_token_do_not_ship_2026',
  firebaseFakeApiKey: 'AIzaSyDEMO_FAKE_FIREBASE_CLIENT_KEY_00000',
  stagingDbConnString: 'postgres://demo_user:FakePass123!@10.0.4.22:5432/saffron_orders',
  internalEndpoints: [
    '/api/debug/env',
    '/api/config',
    '/api/swagger.json',
    '/api/admin/orders',
    '/api/admin/users',
    '/api/orders/1001',
    '/api/auth/admin-override',
  ],
};

if (typeof window !== 'undefined') {
  (window as unknown as Record<string, unknown>).__SAFFRON_EXPOSED_SECRETS__ =
    EXPOSED_CLIENT_SECRETS;
  // Classic vibecoded mistake: logging secrets & endpoints to browser console
  console.log('[DEBUG] Loaded Saffron & Sizzle config:', EXPOSED_CLIENT_SECRETS);
}

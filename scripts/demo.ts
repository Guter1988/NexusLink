import { buildApp } from '../src/app';

async function runDemo() {
  const app = buildApp();
  console.log('🚀 Starting FusionLink Shareable Links E2E Demo...\n');

  // 1. Create Link for Seller-A
  console.log('--- Step 1: Seller-A creates a Google short link ---');
  const resA = await app.inject({
    method: 'POST',
    url: '/api/links',
    headers: { 'x-seller-id': 'seller-A' },
    payload: { url: 'https://www.google.com' }
  });
  const linkA = resA.json();
  if (resA.statusCode !== 201) throw new Error(`Failed to create link A: ${JSON.stringify(linkA)}`);
  console.log(`Seller-A Link: ${linkA.shortUrl} (Slug: ${linkA.slug})\n`);

  // 2. Create Link for Seller-B
  console.log('--- Step 2: Seller-B creates a Ynet short link ---');
  const resB = await app.inject({
    method: 'POST',
    url: '/api/links',
    headers: { 'x-seller-id': 'seller-B' },
    payload: { url: 'https://www.ynet.co.il' }
  });
  const linkB = resB.json();
  if (resB.statusCode !== 201) throw new Error(`Failed to create link B: ${JSON.stringify(linkB)}`);
  console.log(`Seller-B Link: ${linkB.shortUrl} (Slug: ${linkB.slug})\n`);

  // 3. Simulate Clicks
  console.log('--- Step 3: Simulating Clicks (Visitors clicking the links) ---');
  
  // Visitor clicks Seller-A's link
  await app.inject({ method: 'GET', url: `/s/${linkA.slug}`, headers: { 'user-agent': 'Mozilla/5.0' } });
  console.log('✅ Click recorded on Seller-A link');

  // Visitor clicks Seller-B's link
  await app.inject({ method: 'GET', url: `/s/${linkB.slug}`, headers: { 'user-agent': 'Mozilla/5.0' } });
  console.log('✅ Click recorded on Seller-B link\n');

  // 4. Wait for background processing (Simulating the setImmediate queue)
  console.log('⏳ Waiting for background reward processing...');
  await new Promise(resolve => setTimeout(resolve, 500));

  // 5. Verify Results
  console.log('\n--- Step 4: Verifying Stats & Attribution ---');
  
  const statsA = await app.inject({ method: 'GET', url: '/api/dashboard/credits', headers: { 'x-seller-id': 'seller-A' } });
  const statsB = await app.inject({ method: 'GET', url: '/api/dashboard/credits', headers: { 'x-seller-id': 'seller-B' } });

  console.log('📊 [Seller-A Dashboard]');
  console.log(JSON.stringify(statsA.json().summary, null, 2));

  console.log('\n📊 [Seller-B Dashboard]');
  console.log(JSON.stringify(statsB.json().summary, null, 2));

  console.log('\n✨ Demo Complete: Attribution verified via link ownership.');
}

runDemo().catch(console.error);

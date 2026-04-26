/**
 * seed.js – Populate the database with sample data for testing & demonstration.
 * Run: node seed.js
 */

const bcrypt = require('bcryptjs');
const path   = require('path');
const sqlite3 = require('sqlite3').verbose();
const fs      = require('fs');

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

// Run schema first
const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf-8');
db.exec(schema, (err) => {
  if (err) { console.error('Schema error:', err); process.exit(1); }
  console.log('✅ Schema ready');
  seedAll();
});

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function(err) {
      if (err) reject(err);
      else resolve(this.lastID);
    });
  });
}

async function seedAll() {
  try {
    db.run('PRAGMA foreign_keys = ON');

    /* ---- Skills ---- */
    const skills = ['Teaching','Driving','First Aid','Cooking','Gardening','IT Support','Photography','Fundraising','Translation','Event Planning'];
    for (const s of skills) {
      await run(`INSERT OR IGNORE INTO skills (name) VALUES (?)`, [s]);
    }
    console.log('✅ Skills seeded');

    /* ---- Organisations ---- */
    const orgHash = await hashPw('org1234');
    const org2Hash = await hashPw('org1234');
    const org3Hash = await hashPw('org1234');

    const uid1 = await run(`INSERT OR IGNORE INTO users (email,password_hash,role) VALUES (?,?,?)`,
      ['greenearth@demo.com', orgHash, 'organization']);
    const uid2 = await run(`INSERT OR IGNORE INTO users (email,password_hash,role) VALUES (?,?,?)`,
      ['foodbank@demo.com', org2Hash, 'organization']);
    const uid3 = await run(`INSERT OR IGNORE INTO users (email,password_hash,role) VALUES (?,?,?)`,
      ['literacy@demo.com', org3Hash, 'organization']);

    const oid1 = await run(`INSERT OR IGNORE INTO organizations (user_id,name,description,contact_email) VALUES (?,?,?,?)`,
      [uid1,'Green Earth Foundation','Environmental conservation and tree planting projects across the city.','contact@greenearth.demo.com']);
    const oid2 = await run(`INSERT OR IGNORE INTO organizations (user_id,name,description,contact_email) VALUES (?,?,?,?)`,
      [uid2,'City Food Bank','Fighting hunger and food insecurity in our local community.','help@foodbank.demo.com']);
    const oid3 = await run(`INSERT OR IGNORE INTO organizations (user_id,name,description,contact_email) VALUES (?,?,?,?)`,
      [uid3,'Literacy First','Improving reading and writing skills for adults across all ages.','info@literacyfirst.demo.com']);
    console.log('✅ Organisations seeded');

    /* ---- Volunteers ---- */
    const v1Hash = await hashPw('vol1234');
    const v2Hash = await hashPw('vol1234');

    const vuid1 = await run(`INSERT OR IGNORE INTO users (email,password_hash,role) VALUES (?,?,?)`,
      ['alice@demo.com', v1Hash, 'volunteer']);
    const vuid2 = await run(`INSERT OR IGNORE INTO users (email,password_hash,role) VALUES (?,?,?)`,
      ['bob@demo.com', v2Hash, 'volunteer']);

    const vid1 = await run(`INSERT OR IGNORE INTO volunteers (user_id,first_name,last_name,bio,location) VALUES (?,?,?,?,?)`,
      [vuid1,'Alice','Johnson','Passionate about environmental causes and community gardening.','London']);
    const vid2 = await run(`INSERT OR IGNORE INTO volunteers (user_id,first_name,last_name,bio,location) VALUES (?,?,?,?,?)`,
      [vuid2,'Bob','Smith','Retired teacher looking to give back through literacy programs.','Manchester']);
    console.log('✅ Volunteers seeded');

    /* ---- Volunteer Skills ---- */
    // Alice: Gardening(5), Photography(7)
    // Bob: Teaching(1), First Aid(3)
    for (const [vid, sid] of [[vid1,5],[vid1,7],[vid2,1],[vid2,3]]) {
      await run(`INSERT OR IGNORE INTO volunteer_skills (volunteer_id,skill_id) VALUES (?,?)`, [vid, sid]);
    }
    console.log('✅ Volunteer skills seeded');

    /* ---- Opportunities ---- */
    const today = new Date();
    const future = (days) => {
      const d = new Date(today);
      d.setDate(d.getDate() + days);
      return d.toISOString().split('T')[0];
    };

    const opps = [
      [oid1, 'Community Tree Planting Day',      'Join us to plant 500 trees in Riverside Park. All tools provided.',             future(7),  'Riverside Park, London'],
      [oid1, 'River Clean-Up Weekend',            'Help us remove litter and debris from the River Thames bank.',                  future(14), 'South Bank, London'],
      [oid2, 'Charity Bake Sale Assistant',        'Help bake, set up stalls, and sell goods at our annual bake sale fundraiser.', future(10), 'Town Hall, Manchester'],
      [oid2, 'Weekly Food Parcel Packing',         'Pack food parcels every Saturday morning for families in need.',               future(3),  'Warehouse District, Manchester'],
      [oid3, 'Adult Literacy Tutor',               'Teach basic reading and writing skills to adults (2 hrs/week).',              future(5),  'Community Centre, Birmingham'],
      [oid3, 'Children\'s Reading Session',        'Read stories to children aged 5-8 at the local library.',                     future(21), 'Central Library, Leeds'],
    ];

    for (const [orgId, title, desc, date, loc] of opps) {
      await run(`INSERT OR IGNORE INTO opportunities (organization_id,title,description,date,location) VALUES (?,?,?,?,?)`,
        [orgId, title, desc, date, loc]);
    }
    console.log('✅ Opportunities seeded');

    console.log('\n🎉 Sample data loaded successfully!\n');
    console.log('Demo accounts:');
    console.log('  Organisation: greenearth@demo.com / org1234');
    console.log('  Organisation: foodbank@demo.com   / org1234');
    console.log('  Volunteer:    alice@demo.com       / vol1234');
    console.log('  Volunteer:    bob@demo.com         / vol1234\n');

    db.close();
  } catch(err) {
    console.error('Seed error:', err.message);
    db.close();
    process.exit(1);
  }
}

function hashPw(pw) {
  return new Promise((res, rej) => bcrypt.hash(pw, 10, (e, h) => e ? rej(e) : res(h)));
}

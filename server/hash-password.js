// Makes a bcrypt hash of the admin password, to put in .env.
// Usage: npm run hash-password
// The password is typed in the terminal and is never saved anywhere.
const bcrypt = require('bcryptjs');
const readline = require('readline');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

rl.question('Admin password (at least 12 characters): ', async password => {
  rl.close();
  if (password.length < 12) {
    console.log('Too short. Use at least 12 characters.');
    process.exit(1);
  }
  const hash = await bcrypt.hash(password, 12);
  console.log('\nPut this line in your .env file (with the single quotes):\n');
  console.log(`ADMIN_PASSWORD_HASH='${hash}'`);
});

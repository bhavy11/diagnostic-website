// Creates a user with ANY role (admin / collector / user), from the terminal.
// Usage:  node db/create-user.js "Full Name" email@example.com password role
const bcrypt = require('bcryptjs');
const db = require('./index');

async function main() {
  const [name, email, password, role] = process.argv.slice(2);

  if (!name || !email || !password || !role) {
    console.log('Usage: node db/create-user.js "Full Name" email password role');
    process.exit(1);
  }
  if (!['user', 'admin', 'collector'].includes(role)) {
    console.log('role must be one of: user, admin, collector');
    process.exit(1);
  }
  if (password.length < 8) {
    console.log('password must be at least 8 characters');
    process.exit(1);
  }

  const hash = await bcrypt.hash(password, 10);
  const result = await db.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, $4) RETURNING id, name, email, role`,
    [name, email.toLowerCase(), hash, role]
  );
  console.log('Created:', result.rows[0]);
  process.exit(0);
}

main().catch((err) => {
  console.error(err.code === '23505' ? 'That email already exists.' : err.message);
  process.exit(1);
});

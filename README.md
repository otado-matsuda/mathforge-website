# MathForge

**A bilingual mathematical workspace with a database-backed learning environment.**

MathForge combines interactive mathematical tools with **Learning Lab**, a student practice system that records attempts and provides topic-level progress feedback.

## Learning Lab
- PHP 8.1+ API with PDO and MySQL 8+
- Student registration and sign-in
- Daily mathematics challenge with answer explanations
- Persistent attempt history
- Topic-level accuracy and progress summary
- Per-user data isolation

## Mathematical workspaces
- Graphing Calculator — interactive function plotting
- Scientific Calculator — scientific operations and local calculation history
- Mathematical Analysis — roots, extrema, derivatives and intersections
- Equation Solver
- Geometry Tools
- Matrices & Statistics
- Educational articles and mathematics history

## Technology
| Layer | Technology |
|---|---|
| Frontend | React 18, Vite |
| Mathematical engines | Math.js, Nerdamer |
| Formula rendering | KaTeX |
| Graphing | JSXGraph |
| Learning Lab backend | PHP 8.1+, PDO |
| Database | MySQL 8+ |
| Existing app runtime | Node.js |

## Run the frontend locally
\`\`\`bash
npm install
npm run dev
\`\`\`

## Learning Lab installation
1. Create a MySQL database and user in the hosting control panel.
2. Import \`database/schema.sql\` through phpMyAdmin.
3. Copy \`api-php/config.example.php\` to \`api-php/config.php\` on the server.
4. Enter the database host, name, username and password in that server-only file.
5. Open \`/api-php/index.php?action=health\` and confirm that the API reports a connected database.
6. Visit \`/app/learning-lab\`, create a test account and submit a practice answer.

Full Persian instructions: [docs/LEARNING-LAB-SETUP-FA.md](docs/LEARNING-LAB-SETUP-FA.md).

Never commit api-php/config.php or publish database credentials.

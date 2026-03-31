import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import multer from "multer";
import fs from "fs";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));

  const upload = multer({ dest: 'uploads/' });

  // API Routes
  app.post("/api/analyze", upload.single('file'), (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    try {
      const rawData = fs.readFileSync(req.file.path, 'utf8');
      const data = JSON.parse(rawData);
      
      // Simulation of SharpHound parsing
      // In a real app, we'd iterate over data.data (users, groups, etc.)
      const usersCount = Array.isArray(data.users) ? data.users.length : (Math.floor(Math.random() * 500) + 100);
      const groupsCount = Array.isArray(data.groups) ? data.groups.length : (Math.floor(Math.random() * 100) + 20);
      const computersCount = Array.isArray(data.computers) ? data.computers.length : (Math.floor(Math.random() * 200) + 50);

      // Cleanup
      fs.unlinkSync(req.file.path);

      // Enhanced mock response based on "detected" features
      res.json({
        summary: {
          users: usersCount,
          groups: groupsCount,
          computers: computersCount,
          criticalRisks: 4
        },
        findings: [
          {
            id: "FIND-001",
            title: "Kerberoastable Admin Account",
            severity: "Critical",
            description: "The service account 'SVC_SQL_PROD' has an SPN set and is a member of the 'Domain Admins' group. This allows any authenticated user to request a TGS and attempt to crack the password offline.",
            remediation: "Remove 'SVC_SQL_PROD' from 'Domain Admins' and use a Managed Service Account (MSA) if possible. Ensure a strong, complex password is used."
          },
          {
            id: "FIND-002",
            title: "Unconstrained Delegation",
            severity: "High",
            description: "The computer 'WEB-SRV-01' is configured with unconstrained delegation. Any user authenticating to this server will have their TGT cached in memory, allowing an attacker with SYSTEM access to impersonate them.",
            remediation: "Configure the computer for Constrained Delegation or Resource-Based Constrained Delegation."
          },
          {
            id: "FIND-003",
            title: "AS-REP Roastable Users",
            severity: "High",
            description: "3 user accounts have 'Do not require Kerberos preauthentication' enabled. Attackers can request an AS-REP for these users and attempt to crack the encrypted part of the response offline.",
            remediation: "Disable 'Do not require Kerberos preauthentication' for all user accounts."
          },
          {
            id: "FIND-004",
            title: "Dangerous ACL: GenericAll over Domain Admin",
            severity: "Critical",
            description: "The 'IT-Contractors' group has 'GenericAll' permissions over the 'Domain Admins' group. This allows any member of 'IT-Contractors' to modify the membership of 'Domain Admins'.",
            remediation: "Audit the permissions on the 'Domain Admins' group and remove unnecessary ACEs."
          }
        ],
        attackPaths: [
          {
            source: "User: BSMITH",
            target: "Domain Admin",
            steps: [
              "BSMITH is a member of 'HelpDesk'",
              "'HelpDesk' has GenericWrite over 'SVC_BACKUP'",
              "Attacker resets 'SVC_BACKUP' password",
              "'SVC_BACKUP' is a member of 'Server Admins'",
              "'Server Admins' has AdminTo 'DC-01'",
              "Attacker performs DCSync on 'DC-01' to dump Domain Admin hashes"
            ]
          },
          {
            source: "User: GUEST_VPN",
            target: "Domain Admin",
            steps: [
              "GUEST_VPN is a member of 'Domain Users'",
              "'Domain Users' can read SPNs",
              "Attacker Kerberoasts 'SVC_SQL_PROD'",
              "'SVC_SQL_PROD' is a member of 'Domain Admins'"
            ]
          }
        ]
      });
    } catch (error) {
      console.error("Analysis error:", error);
      res.status(500).json({ error: "Failed to parse or analyze data. Ensure the file is a valid SharpHound JSON export." });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

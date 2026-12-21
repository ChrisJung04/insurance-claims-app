# Insurance Claims Web App

A role-based insurance claims web app built by a 4-person team for CSCI 387 (Software Design
and Development, University of Mississippi, Fall 2025). Customers file claims with evidence
photos, agents review and decide on them, and supervisors approve agent decisions and assign
work. Built with HTML, CSS and JavaScript on Firebase Authentication and Cloud Firestore.

## My contributions (Chris Jung)

I built the agent side of the app:

- **Agent dashboard** (`agentdash.js`): a live Firestore listener on the claims assigned to
  the signed-in agent, with counts of assigned, pending and evidence-backed claims. Approve
  and reject decisions go to an `agent_actions` queue for supervisor sign-off, and the claim
  stays locked until the supervisor acts.
- **Claim review** (`agentView.js`): pending claims with their evidence photo in a modal,
  plus approve and reject actions.
- **Agent profile** (`agentProfile.js`): loads and saves the agent's `users` record, and
  creates it on first sign-in.
- **Agent-customer messaging** (`agentMessages.js`): a customer list with search, and a
  live chat thread per customer. Both sides derive the same conversation ID from the two
  user IDs, so they read one shared thread.

## Team

| Member | Main areas |
|---|---|
| Chris Jung ([@ChrisJung04](https://github.com/ChrisJung04)) | Agent dashboard, claim review, agent profile, messaging |
| Tyler Skipworth ([@tylerskipworth22](https://github.com/tylerskipworth22)) | Site layout and styling, navigation, customer claim and document pages |
| [@bnoor-22](https://github.com/bnoor-22) | Supervisor (super user) dashboard and approvals, profile pages |
| Evan Drye ([@evandrye](https://github.com/evandrye)) | Sign-up, login and role application |

The full commit history from the team repository is kept here, so each person's work is
credited to them.

## Pages by role

- **Customer:** `userDash.html`, `userFileClaim.html`, `userViewClaim.html`, `userDocuments.html`, `userMessages.html`, `userProfile.html`
- **Agent:** `agentDash.html`, `agentView.html`, `agentCompleteClaims.html`, `agentMessages.html`, `agentProfile.html`
- **Supervisor:** `superDash.html`, `superAgentApprove.html`, `superProfile.html`

All pages are in `GroupProject/`. Start at `index.html`.

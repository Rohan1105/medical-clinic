# Medical Clinic Booking System

A serverless, event-driven medical clinic booking application that demonstrates transactional workflows, pricing rules, system-wide quota enforcement, and SAGA-based compensation with real-time status updates.

---

## How to Run the Application

### Prerequisites
- Node.js (v18+)
- AWS account with credentials configured
- Serverless Framework
- Angular CLI

---

### Backend Setup

```bash
cd backend
npm install
npx serverless deploy

### Frontend 

cd frontend
npm install
ng serve

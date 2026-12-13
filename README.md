# WaitLess – Queue Booking and Tracking System

## 1. Project Name and Description

**WaitLess** is a MERN stack-based queue booking and tracking application designed to reduce waiting time at service centres.

Instead of waiting physically in long queues, customers can browse available service centres, book queue tokens online, track their queue position, and plan when to leave based on the estimated waiting time.

The application provides separate access for customers, staff, and administrators, making queue management easier and more organized.

## 2. Features and Functionality

### Customer Features

- Register and log in securely.
- Browse available service centres and their services.
- Book queue tokens online.
- Receive a unique daily token number for each service.
- View current token number, queue position, and estimated waiting time.
- Enter travel time and get a suggested departure time.
- View booking history and individual booking details.
- Cancel active bookings.

### Staff Features

- Register for a staff account and wait for admin approval.
- Access assigned service centres.
- View and manage customer queues.
- Call the next waiting customer.
- Mark tokens as completed or skipped.
- Track the current serving and waiting tokens.

### Admin Features

- Manage service centres and their details.
- Add, update, activate, or deactivate services.
- View staff registrations.
- Approve or reject staff accounts.
- Assign staff members to service centres.
- Manage staff assignments and service availability.

### Additional Features

- Role-based access control.
- Secure password hashing and JWT authentication.
- Atomic token number generation to avoid duplicate numbers.
- Database constraints to maintain queue consistency.
- Responsive user interface.
- Loading, empty, and error states for better user experience.

## 3. Technologies Used

### Frontend

- React 19 – Building the user interface.
- React Router 7 – Client-side navigation.
- Axios – Communicating with backend APIs.
- Vite 6 – Development server and production build.
- CSS – Styling and responsive layouts.

### Backend

- Node.js – JavaScript runtime.
- Express.js 4 – Backend API development.
- Mongoose 9 – MongoDB object modelling.
- JSON Web Token (JWT) – User authentication.
- bcryptjs – Password hashing.
- CORS – Cross-origin request handling.
- dotenv – Environment variable management.

### Database

- MongoDB – Storing users, service centres, services, queue tokens, and token counters.

### Development Tools

- Visual Studio Code
- Git and GitHub
- Postman
- Code0 with Codex for project analysis and development assistance.

## 4. Application Architecture

WaitLess follows a three-layer MERN stack architecture.

### Architecture Overview

```text
              CUSTOMER / STAFF / ADMIN
                         |
                         v
               REACT FRONTEND
                 (React + Vite)
                         |
                         v
                 AXIOS API CALLS
                         |
                         v
               EXPRESS BACKEND
                         |
             -----------------------
             |          |          |
             v          v          v
          Routes   Middleware  Controllers
                                  |
                                  v
                            MONGOOSE MODELS
                                  |
                                  v
                              MONGODB
```

### Project Folder Structure

```text
WaitLess/
|
|-- client/
|   |-- src/
|   |   |-- components/
|   |   |-- context/
|   |   |-- pages/
|   |   |-- services/
|   |   |-- styles/
|   |   |-- App.jsx
|   |   |-- main.jsx
|   |-- package.json
|
|-- server/
|   |-- src/
|   |   |-- config/
|   |   |-- controllers/
|   |   |-- middleware/
|   |   |-- models/
|   |   |-- routes/
|   |   |-- services/
|   |   |-- app.js
|   |   |-- server.js
|   |-- scripts/
|   |-- package.json
|
|-- README.md
```

### Architecture Explanation

- The React frontend handles user interactions and displays information.
- Axios sends HTTP requests to the Express backend.
- Express routes direct requests to the appropriate controllers.
- Middleware handles authentication, role verification, and authorization.
- Controllers process application logic and communicate with MongoDB through Mongoose.
- MongoDB stores application data and maintains important constraints through indexes.

The application has separate workflows for customers, staff, and administrators.

## 5. Setup and Installation Instructions

### Prerequisites

Make sure the following are installed:

- Node.js 20 or later
- npm
- MongoDB (local installation or MongoDB Atlas)
- Git

### Step 1: Clone the Repository

```bash
git clone https://github.com/Harshi-1401/WaitLess.git
cd WaitLess
```

### Step 2: Install Backend Dependencies

```bash
cd server
npm install
```

### Step 3: Configure Environment Variables

Create a `.env` file inside the `server` directory.

Add the following configuration:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_secret_key
```

Replace the MongoDB connection string and JWT secret with your own values.

Do not upload your `.env` file or expose sensitive credentials on GitHub.

### Step 4: Install Frontend Dependencies

Open another terminal:

```bash
cd client
npm install
```

## 6. Instructions to Run the Application

### Start the Backend

From the `server` directory:

```bash
npm run dev
```

The backend runs at:

`http://localhost:5000`

### Start the Frontend

From the `client` directory:

```bash
npm run dev
```

The frontend runs at:

`http://localhost:5173`

### Verify Backend

Open the following endpoint in your browser:

`http://localhost:5000/api/health`

It should return a healthy API status.

### Production Build

From the `client` directory:

```bash
npm run build
```

### Main Application Routes

| Route                     | Purpose                |
| ------------------------- | ---------------------- |
| `/`                       | Home page              |
| `/register`               | User registration      |
| `/login`                  | User login             |
| `/centres`                | Browse service centres |
| `/centres/:id`            | View centre details    |
| `/book-token`             | Book a queue token     |
| `/bookings`               | View customer bookings |
| `/bookings/:id`           | Track booking details  |
| `/staff`                  | Staff dashboard        |
| `/staff/queue/:serviceId` | Manage service queue   |
| `/admin`                  | Admin dashboard        |

## 7. Screenshots or Short Demonstration

The following screenshots demonstrate the main application workflows.

### Home Page

![WaitLess Home Page](screenshots/home.png)

### Customer Dashboard and Booking

![Customer Booking](screenshots/customer-booking.png)

### Queue Tracking

![Queue Tracking](screenshots/queue-tracking.png)

### Staff Dashboard

![Staff Dashboard](screenshots/staff-dashboard.png)

### Admin Dashboard

![Admin Dashboard](screenshots/admin-dashboard.png)

**Live Application:** [https://wait-less-two.vercel.app/]

**GitHub Repository:** https://github.com/Harshi-1401/WaitLess

## 8. AI Development Experience – Code0

I used Code0 with Codex to understand and review my WaitLess project during the development and final verification stage.

Since the application was already completed and deployed, I used Code0 in read-only mode to analyse the existing codebase without modifying the working application.

Code0 helped me understand the overall project architecture, frontend and backend structure, authentication flow, queue management logic, database models, and existing tests.

It also helped me identify important implementation details and prepare for technical discussions about the project.

I independently reviewed the Code0 findings against the actual source code to understand how the features were implemented.

## 9. Specific Tasks Where Code0 Was Used

### Task 1: Project Architecture Analysis

- **What I asked:** Analyse the overall architecture and explain how the frontend, backend, and database communicate.
- **How Code0 helped:** It explained the React, Express, and MongoDB integration and the responsibilities of different folders.
- **What I verified:** I checked the actual project folder structure and application files.
- **Outcome:** I gained a clearer understanding of the complete application architecture.

### Task 2: Authentication and Authorization Review

- **What I asked:** Review user registration, login, JWT authentication, password hashing, and role-based access.
- **How Code0 helped:** It traced the authentication flow and explained the access restrictions for customers, staff, and administrators.
- **What I verified:** I checked the authentication controllers, middleware, and user model.
- **Outcome:** I understood how user authentication and role-based authorization are implemented.

### Task 3: Queue Management Analysis

- **What I asked:** Explain token generation, queue position calculation, waiting-time estimation, and staff queue operations.
- **How Code0 helped:** It identified the atomic MongoDB counter update, queue calculation logic, and database constraints.
- **What I verified:** I reviewed the token controllers, queue service, models, and indexes.
- **Outcome:** I gained a better understanding of how duplicate token allocation is prevented and how queue operations are handled.

### Task 4: Database and Testing Review

- **What I asked:** Analyse the MongoDB models, relationships, indexes, and existing backend integration tests.
- **How Code0 helped:** It explained the database structure and the purpose of the existing test scripts.
- **What I verified:** I inspected the Mongoose models and test files. I did not execute database-modifying tests during this review.
- **Outcome:** I understood the database relationships and the application functionalities covered by the existing tests.

### Task 5: Technical Interview Preparation

- **What I asked:** Identify important technical concepts, implementation details, and possible interview questions based on the actual project.
- **How Code0 helped:** It highlighted important topics such as JWT authentication, atomic updates, queue consistency, and authorization.
- **What I verified:** I compared the explanations with the actual implementation.
- **Outcome:** It helped me prepare to explain my technical decisions and project implementation more confidently.

---

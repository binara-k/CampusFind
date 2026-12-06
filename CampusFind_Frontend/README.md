# CampusFind Frontend

## 1. Overview

The CampusFind frontend is developed using Angular 22.0.8 and TypeScript 6.0.2. It provides the user interface for the CampusFind Lost and Found Management System.

## 2. Requirements

- Node.js
- npm

## 3. Installation

Open a terminal in the `CampusFind_Frontend` directory and run:

```bash
npm install
```

## 4. Run the Application

Start the Angular development server:

```bash
npm start
```

Open the application in your browser:

`http://localhost:4200`

## 5. Build the Application

To generate a production build, run:

```bash
npm run build
```

## 6. Backend Connection

The frontend communicates with the CampusFind Spring Boot backend through REST APIs.

Ensure that the PostgreSQL database and Spring Boot backend are running before using the application.

The backend runs at:

`http://localhost:8080`
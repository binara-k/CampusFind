# CampusFind – Project Documentation

## 1. Project Overview

CampusFind is a web-based University Lost and Found Management System developed to help university students and staff report lost and found items, search for reported items, submit claims, and manage the return of belongings.

The system provides a centralized platform to make the lost and found process easier, more organized, and more efficient within a university environment.

## 2. Technologies Used

### Frontend
- Angular 22.0.8
- TypeScript 6.0.2
- HTML and CSS
- Bootstrap Icons 1.13.1
- RxJS 7.8.2

### Backend
- Java 25
- Spring Boot 4.1.0
- Spring Data JPA
- Maven
- Lombok

### Database
- PostgreSQL 17

## 3. User Roles

- **Student:** Register, log in, report lost and found items, browse items, submit claims, and manage personal reports and notifications.
- **Staff:** Access the system's lost and found facilities using a staff account.
- **Admin:** Manage users, categories, item reports, claims, and other administrative activities through the admin dashboard.

## 4. Main Features

- User registration and login
- Student and staff profiles
- Lost item reporting
- Found item reporting
- Browse and search lost and found items
- Submit and manage item claims
- Notifications
- Item return management
- System statistics and analytics
- Admin dashboard and management features

## 5. Project Structure

- `CampusFind_Frontend` – Angular frontend source code.
- `CampusFind_Backend` – Spring Boot backend source code and uploaded image directory.
- `Database` – PostgreSQL database schema SQL file.
- `Documentation` – Additional project documentation.
- `resources.txt` – Software versions and development resources.

## 6. Software Requirements

- Node.js and npm
- Java Development Kit (JDK) 25
- PostgreSQL 17
- A web browser

The project uses the Maven Wrapper included in the backend, so a separate Maven installation is not required.

## 7. Database Setup

1. Install and start PostgreSQL.
2. Create a database named `campusfind_db`.
3. Open a terminal in the main `CampusFind` project directory.
4. Execute the SQL file in the `Database` directory:

```powershell
psql -U postgres -d campusfind_db -f "Database/CampusFind_Database.sql" -W
```

5. Enter your PostgreSQL password when prompted.

**Note:** The included SQL file contains the database schema, including table structures, sequences, and constraints. It does not contain the original development records. You can add your own records when using the application.

The PostgreSQL `bin` directory must be added to the system PATH to use the `psql` command directly. Alternatively, use the full path to `psql.exe`, adjusting it according to your PostgreSQL installation.

The application uses the following database connection URL:

`jdbc:postgresql://localhost:5432/campusfind_db`

Configure your local PostgreSQL credentials using the following environment variables:

- `DB_USERNAME`
- `DB_PASSWORD`

## 8. Running the Application

Start the services in the following order.

### 8.1 Start the Backend

1. Open a PowerShell terminal in the `CampusFind_Backend` directory.
2. Configure the PostgreSQL environment variables using your local credentials:

```powershell
$env:DB_USERNAME="postgres"
$env:DB_PASSWORD="your_postgresql_password"
```

3. Run the Spring Boot application:

```powershell
.\mvnw.cmd spring-boot:run
```

The backend runs at:

`http://localhost:8080`

### 8.2 Start the Frontend

1. Open another terminal in the `CampusFind_Frontend` directory.
2. Install the required dependencies:

```bash
npm install
```

3. Start the Angular application:

```bash
npm start
```

4. Open the application in a web browser:

`http://localhost:4200`

## 9. Important Notes

- Ensure PostgreSQL is running before starting the backend.
- Ensure the database connection settings are correct.
- The frontend communicates with the Spring Boot backend.
- The backend `uploads` directory stores profile images and images submitted with lost and found item reports.
- The GitHub repository includes an empty `uploads` directory maintained using `.gitkeep`. Uploaded development images are not included.
- Users can upload their own images when running the application.
- Frontend dependencies can be restored using `npm install`.
- The frontend production build can be generated using `npm run build`.
- Always use your own local PostgreSQL credentials.

## 10. Troubleshooting

- **Database connection error:** Check whether PostgreSQL is running and verify the database name, username, and password.
- **Port already in use:** Ensure ports 8080 and 4200 are available before starting the backend and frontend.
- **Frontend dependency error:** Run `npm install` inside the frontend directory.
- **Uploaded images not displaying:** Ensure the backend `uploads` directory exists and check whether the required images have been uploaded.
- **Backend startup error:** Verify that Java 25 is installed and available in your system PATH.

---

Developed as an individual academic project for the Database Systems module at Rajarata University of Sri Lanka.
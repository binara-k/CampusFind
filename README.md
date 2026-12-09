# CampusFind – University Lost and Found Management System

CampusFind is a web-based University Lost and Found Management System developed as an individual academic project for the Database Systems module at Rajarata University of Sri Lanka.

The system provides a centralized platform for university students and staff to report lost and found belongings, submit claims, and manage the return process.

## Screenshots

### Home Page

![CampusFind Home Page](screenshots/campusfind-home.png)

## Features

- **User Authentication:** User registration, login, role-based access and secure password hashing using BCrypt.
- **Lost Item Reporting:** Users can report belongings they have lost.
- **Found Item Reporting:** Users can report items they have found on campus.
- **Claim Management:** Users can submit claims with proof descriptions and contact information.
- **Return Management:** Supports the confirmation process between finders and claimants.
- **Notifications:** Keeps users informed about relevant system activities.
- **Admin Dashboard:** Administrators can manage users, categories, lost items, found items and claims.
- **System Analytics:** Displays statistics about lost, found and returned items.
- **Profile Management:** Users can manage their account information and profile images.

## Technologies Used

### Frontend
- Angular 22
- TypeScript 6
- Bootstrap Icons
- HTML and CSS
- RxJS

### Backend
- Java 25
- Spring Boot 4.1
- Spring Data JPA
- Maven
- Lombok
- REST APIs

### Database
- PostgreSQL 17

## Database Design

The database was designed following Third Normal Form (3NF) principles to minimize data redundancy and maintain data integrity.

The system consists of seven main tables:

1. `app_user`
2. `category`
3. `lost_item`
4. `found_item`
5. `claim`
6. `notification`
7. `return_record`

Primary keys and foreign keys establish relationships between the tables.

The database schema and SQL backup are available in the `Database` directory.

## Project Structure

```text
CampusFind/
│
├── CampusFind_Backend/
│   └── src/
│
├── CampusFind_Frontend/
│   └── src/
│
├── Database/
│   └── CampusFind_Database.sql
│
├── Documentation/
│   └── README.md
│
├── screenshots/
│   └── campusfind-home.png
│
├── README.md
├── resources.txt
└── .gitignore
```

## Installation and Setup

### Prerequisites

- Java 25
- Node.js and npm
- PostgreSQL 17
- Angular CLI (if required)
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/binara-k/CampusFind.git
cd CampusFind
```

### 2. Database Setup

1. Create a PostgreSQL database named `campusfind_db`.
2. Open pgAdmin 4.
3. Restore or execute the SQL script available in the `Database` directory.
4. Configure the backend database connection using your local PostgreSQL credentials.

### 3. Run the Backend

Open a terminal inside `CampusFind_Backend` and execute:

```bash
mvnw.cmd spring-boot:run
```

The backend runs at:

`http://localhost:8080`

### 4. Run the Frontend

Open another terminal inside `CampusFind_Frontend` and execute:

```bash
npm install
npm start
```

The frontend runs at:

`http://localhost:4200`

## Security

- Passwords are stored using BCrypt hashing.
- Password validation enforces complexity requirements.
- Role-based access control is implemented.
- Input validation and sanitization are applied.
- Database credentials and sensitive configuration should be maintained outside the public repository.

## Project Information

**Project Name:** CampusFind  
**Project Type:** Individual Academic Project  
**Module:** Database Systems  
**University:** Rajarata University of Sri Lanka  
**Developer:** Binara Karunathilake  
**Role:** ICT Undergraduate

---

Developed as an academic project to apply practical knowledge of database management, full-stack web development and software engineering.
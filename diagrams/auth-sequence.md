# Authentication Flow

```mermaid
sequenceDiagram
    participant Client
    participant Gateway
    participant Auth Service
    participant Database

    Note over Client, Database: Signup Flow
    Client->>Gateway: POST /v1/auth/signup
    Gateway->>Auth Service: Proxy Request
    Auth Service->>Auth Service: Validate Input (Zod)
    Auth Service->>Database: Check if User Exists
    alt User Exists
        Auth Service-->>Gateway: 400 Bad Request
        Gateway-->>Client: 400 Bad Request
    else User New
        Auth Service->>Database: Create User
        Auth Service->>Auth Service: Generate JWT & Refresh Token
        Auth Service-->>Gateway: 201 Created (User + Tokens)
        Gateway-->>Client: 201 Created
    end

    Note over Client, Database: Login Flow
    Client->>Gateway: POST /v1/auth/signin
    Gateway->>Auth Service: Proxy Request
    Auth Service->>Database: Find User
    Auth Service->>Auth Service: Verify Password (bcrypt)
    Auth Service->>Auth Service: Generate JWT & Refresh Token
    Auth Service-->>Gateway: 200 OK (User + Tokens)
    Gateway-->>Client: 200 OK

    Note over Client, Database: Refresh Token Flow
    Client->>Gateway: POST /v1/auth/refresh-token
    Gateway->>Auth Service: Proxy Request
    Auth Service->>Database: Validate Refresh Token
    Auth Service->>Auth Service: Generate New Access Token
    Auth Service-->>Gateway: 200 OK (New Token)
    Gateway-->>Client: 200 OK
```

# Database Schema (ER Diagram)

```mermaid
erDiagram
    User {
        String id PK
        String email UK
        String password
        String name
        Role role "default: USER"
        DateTime createdAt
        DateTime updatedAt
    }

    RefreshToken {
        String id PK
        String token UK
        String userId FK
        DateTime expiresAt
        Boolean revoked
        DateTime createdAt
    }

    User ||--o{ RefreshToken : "has many"
```

# Component Structure (Layered Architecture)

This diagram illustrates the internal structure of a single microservice (e.g., Auth Service), following the Controller-Service pattern.

```mermaid
graph TD
    Request[HTTP Request] --> Middleware[Middleware (Validation/Auth)]
    Middleware --> Controller[Controller Layer]
    
    subgraph "Business Logic"
        Controller --> Service[Service Layer]
    end
    
    subgraph "Data Access"
        Service --> Prisma[Prisma Client]
        Service --> Redis[Redis Client]
        Prisma --> DB[(Database)]
        Redis --> Cache[(Redis Cache)]
    end
    
    Service --> Utils[Shared Utils]
    Controller --> Response[HTTP Response]
```

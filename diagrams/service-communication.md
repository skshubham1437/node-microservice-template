# Service Communication

This diagram illustrates how the Gateway routes requests to different microservices.

```mermaid
graph LR
    Client -->|HTTP Request| Gateway
    Client -->|WebSocket| Gateway
    
    Gateway -->|/auth/*| AuthService[Auth Service]
    Gateway -->|/users/*| UsersService[Users Service]
    
    AuthService -->|Read/Write| DB[(Postgres)]
    UsersService -->|Read Only| DB
    UsersService -->|Cache| Redis[(Redis)]
    
    subgraph Observability
        Prometheus -->|Scrape| Gateway
        Prometheus -->|Scrape| AuthService
        Prometheus -->|Scrape| UsersService
        
        Gateway -->|Logs| Loki
        AuthService -->|Logs| Loki
        UsersService -->|Logs| Loki
        
        Gateway -->|Traces| Jaeger
        AuthService -->|Traces| Jaeger
        UsersService -->|Traces| Jaeger
    end
```

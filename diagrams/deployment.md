# Deployment Diagram (Docker Compose)

This diagram shows how the application containers are deployed and networked in the local development environment.

```mermaid
graph TD
    subgraph Host Machine
        subgraph Docker Network
            Gateway[Gateway Container]
            Auth[Auth Service Container]
            Users[Users Service Container]
            Postgres[Postgres Container]
            Redis[Redis Container]
            
            subgraph Observability
                Prometheus[Prometheus]
                Grafana[Grafana]
                Loki[Loki]
                Promtail[Promtail]
                Jaeger[Jaeger]
            end
        end
        
        Client[Browser/Postman] -->|Port 3000| Gateway
        Client -->|Port 3003| Grafana
        Client -->|Port 9090| Prometheus
        Client -->|Port 16686| Jaeger
        
        Gateway -->|Internal Network| Auth
        Gateway -->|Internal Network| Users
        Auth -->|Internal Network| Postgres
        Users -->|Internal Network| Postgres
        Auth -->|Internal Network| Redis
        Users -->|Internal Network| Redis
        
        Prometheus -->|Scrape| Gateway
        Prometheus -->|Scrape| Auth
        Prometheus -->|Scrape| Users
        
        Promtail -->|Logs| Loki
        Gateway -->|Traces| Jaeger
    end
```

# System Architecture

```mermaid
graph TD
    Client[Client (Web/Mobile)] --> Gateway[API Gateway (Port 3000)]
    Client -.->|Socket.io| Gateway
    
    subgraph Services
        Gateway --> Auth[Auth Service (Port 3001)]
        Gateway --> Users[Users Service (Port 3002)]
    end
    
    subgraph Infrastructure
        Auth --> DB[(Postgres DB)]
        Users --> DB
        Users --> Redis[(Redis Cache)]
        Gateway --> Redis
    end
    
    subgraph Observability Stack
        Prometheus[Prometheus (Metrics)]
        Grafana[Grafana (Dashboards)]
        Loki[Loki (Logs)]
        Jaeger[Jaeger (Tracing)]
        
        Prometheus --> Services
        Services --> Loki
        Services --> Jaeger
        Grafana --> Prometheus
        Grafana --> Loki
        Grafana --> Jaeger
    end
    
    subgraph Shared Packages
        Auth -.-> Common[@repo/common]
        Users -.-> Common
        Auth -.-> Database[@repo/database]
        Users -.-> Database
        Auth -.-> Logger[@repo/logger]
        Users -.-> Logger
    end
```

# Scalability Notes — TaskFlow API

## Current Architecture

```
Client (React) → Nginx → Express API → PostgreSQL
```

A monolithic architecture suitable for small-to-medium scale. This document outlines how to evolve it.

---

## 1. Horizontal Scaling (Load Balancing)

**Problem:** Single API instance is a bottleneck under high traffic.

**Solution:** Run multiple stateless API instances behind a load balancer.

```
                    ┌─ API Instance 1 ─┐
Client → Nginx LB ──┤─ API Instance 2 ─├──→ PostgreSQL
                    └─ API Instance 3 ─┘
```

**Implementation:**
- JWT is stateless — no session affinity needed
- Use **Nginx** or **AWS ALB** as the load balancer
- Scale with `docker-compose --scale backend=3`
- In Kubernetes: set `replicas: 3` in the Deployment spec

---

## 2. Caching with Redis

**Problem:** Repeated DB queries for the same data (e.g., admin stats, user lookups).

**Solution:** Cache frequent reads in Redis with TTL.

```javascript
// Example: Cache admin stats for 60 seconds
const cached = await redis.get('admin:stats')
if (cached) return JSON.parse(cached)

const stats = await computeStats()
await redis.setex('admin:stats', 60, JSON.stringify(stats))
return stats
```

**Use cases:**
| Cache | TTL | Benefit |
|-------|-----|---------|
| Auth user lookup | 5 min | Avoid DB hit per request |
| Admin stats | 60 sec | Expensive aggregation |
| Task list by user | 30 sec | Reduce query load |

**Invalidation:** Clear user-specific caches on write operations.

---

## 3. Microservices Decomposition

**Problem:** As the app grows, a single monolith becomes hard to deploy and scale independently.

**Solution:** Split into domain services.

```
                              ┌── Auth Service (port 5001)
API Gateway (Nginx/Kong) ─────┤── Task Service (port 5002)
                              └── Admin Service (port 5003)
```

**Services:**
| Service | Responsibility | DB |
|---------|---------------|-----|
| Auth Service | Register, login, JWT | users table |
| Task Service | CRUD for tasks | tasks table |
| Admin Service | User management, stats | read replica |
| Notification Service | Email on task changes | async queue |

**Communication:** REST or gRPC for sync; RabbitMQ/Kafka for async events.

---

## 4. Database Scaling

### Read Replicas
Route read queries (GET) to replicas, writes to primary:
```javascript
// Sequelize supports read replication natively
dialectOptions: {
  replication: {
    read:  [{ host: 'replica.db', username, password }],
    write: { host: 'primary.db', username, password }
  }
}
```

### Connection Pooling
Use **PgBouncer** in front of PostgreSQL to limit connection overhead at scale.

### Sharding (Future)
Partition tasks table by `userId` range for multi-tenant scale.

---

## 5. Async Processing & Queues

Move slow operations off the request path:

| Operation | Sync Problem | Async Solution |
|-----------|-------------|---------------|
| Email notifications | Blocks response | BullMQ + Redis |
| PDF report export | CPU intensive | Worker queue |
| Audit log writes | Adds latency | Fire-and-forget Kafka |

```javascript
// Add to queue instead of blocking
await emailQueue.add('welcome', { userId, email })
// Worker picks it up independently
```

---

## 6. API Gateway

Replace direct Nginx routing with an API Gateway (Kong / AWS API Gateway):

- **Rate limiting** per user/IP at gateway level
- **JWT validation** offloaded from app
- **Request routing** to microservices
- **API versioning** management
- **Analytics & monitoring** built-in

---

## 7. Observability Stack

| Tool | Purpose |
|------|---------|
| **Winston + ELK** | Structured logging, log aggregation |
| **Prometheus + Grafana** | Metrics dashboards (req/s, latency, errors) |
| **Jaeger / Zipkin** | Distributed tracing across microservices |
| **Sentry** | Real-time error tracking |

---

## 8. Kubernetes Deployment

```yaml
# backend/k8s-deployment.yaml (example)
apiVersion: apps/v1
kind: Deployment
metadata:
  name: taskflow-api
spec:
  replicas: 3
  selector:
    matchLabels:
      app: taskflow-api
  template:
    spec:
      containers:
        - name: api
          image: taskflow-api:latest
          resources:
            requests: { cpu: 100m, memory: 128Mi }
            limits:   { cpu: 500m, memory: 512Mi }
```

**With HPA (Horizontal Pod Autoscaler):**
```bash
kubectl autoscale deployment taskflow-api --cpu-percent=70 --min=2 --max=10
```

---

## 9. CDN & Static Assets

- Serve React frontend via **CloudFront / Cloudflare CDN**
- Cache static assets with long TTLs (1 year for hashed bundles)
- Reduces latency globally; removes static file load from backend

---

## 10. Evolution Roadmap

```
Phase 1 (Now):    Monolith + PostgreSQL + Docker
Phase 2 (Scale):  + Redis cache + Load balancer + Read replica
Phase 3 (Grow):   + Message queue + Microservices split
Phase 4 (Enterprise): + Kubernetes + API Gateway + CDN + Full observability
```

---

## Summary

| Concern | Solution |
|---------|---------|
| High traffic | Horizontal scaling + load balancer |
| Slow reads | Redis caching + DB read replicas |
| Feature isolation | Microservices decomposition |
| Background work | Message queues (BullMQ / Kafka) |
| Global latency | CDN for frontend static assets |
| Observability | ELK + Prometheus + Sentry |
| Container orchestration | Kubernetes with HPA |

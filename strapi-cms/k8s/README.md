# K8s manifests - Strapi trên EKS (namespace do2602-lhlong)

Triển khai theo thứ tự:

## 1. PostgreSQL (Helm - bitnami)
```bash
helm repo add bitnami https://charts.bitnami.com/bitnami
# copy postgres-values.example.yaml -> postgres-values.yaml, điền mật khẩu thật
helm install strapi-db bitnami/postgresql -n do2602-lhlong -f postgres-values.yaml
```

## 2. Secret cho Strapi (các khóa bí mật, tạo bằng lệnh - KHÔNG commit)
```bash
kubectl -n do2602-lhlong create secret generic strapi-secrets \
  --from-literal=APP_KEYS="$(openssl rand -base64 16),$(openssl rand -base64 16)" \
  --from-literal=API_TOKEN_SALT="$(openssl rand -base64 16)" \
  --from-literal=ADMIN_JWT_SECRET="$(openssl rand -base64 16)" \
  --from-literal=TRANSFER_TOKEN_SALT="$(openssl rand -base64 16)" \
  --from-literal=JWT_SECRET="$(openssl rand -base64 16)" \
  --from-literal=ENCRYPTION_KEY="$(openssl rand -base64 16)"
```

## 3. Strapi (Deployment + Service) + Ingress (ALB)
```bash
kubectl apply -f strapi.yaml
kubectl apply -f strapi-ingress.yaml
kubectl -n do2602-lhlong get ingress strapi   # lấy tên miền ALB -> /admin
```

## Ghi chú môi trường (2026-07-05)
- Cụm do2602 dùng chung, node t2.small (max 11 pod) hết chỗ -> đã tạo node group riêng
  `do2602-lhlong-ng` (t3.large, SPOT) + taint/label `owner=lhlong` (gắn tay bằng kubectl vì
  `create-nodegroup` không áp `--labels/--taints`).
- PostgreSQL chạy `emptyDir` (persistence.enabled=false) vì EBS CSI của cụm CrashLoop do
  SCP tầng AWS Organizations chặn `eks-auth:AssumeRoleForPodIdentity`. => dữ liệu KHÔNG bền
  qua restart pod / thay node. Fix thật: chuyển EBS CSI sang IRSA hoặc gỡ SCP (tầng admin).

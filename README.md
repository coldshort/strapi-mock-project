# Strapi CMS trên AWS EKS + CI/CD (Mock Project)

Hệ thống CMS hoàn chỉnh triển khai trên AWS theo mô hình hiện đại: container hóa, chạy trên Kubernetes (EKS), tự động hóa build & deploy bằng CI/CD, expose ra Internet qua ALB với HTTPS.

- **Học viên:** Lê Hoàng Long - Lớp DevOps DO2602
- **Backend/CMS:** Strapi v5.49.0 (headless CMS, Node.js) + PostgreSQL
- **Frontend:** Next.js 14 (App Router, nền React 18) đọc API Strapi

> Đây là repo **source code** để tham khảo. Báo cáo/thuyết trình + screenshot nằm ở tài liệu nộp bài riêng.

## Kiến trúc (luồng triển khai)

```
Source (GitHub) -> Docker build image -> push ECR
   -> Kubernetes (EKS) kéo image chạy trong Pod
   -> ALB (Ingress) đưa ra Internet qua HTTPS (Route53 + ACM)
Jenkins tự động hóa toàn bộ chuỗi trên (CI/CD).
```

## Công nghệ (Stack)

| Thành phần | Công nghệ | Vai trò |
|---|---|---|
| CMS | Strapi v5.49.0 (Node.js) | Backend headless CMS, cung cấp API nội dung |
| Frontend | Next.js 14 (React 18) | Giao diện hiển thị, đọc dữ liệu từ API Strapi |
| Database | PostgreSQL | Lưu dữ liệu của Strapi |
| Đóng gói | Docker (multi-stage) | Đóng ứng dụng thành image |
| Kho image | AWS ECR | Lưu trữ Docker image |
| Điều phối | AWS EKS (Kubernetes v1.34) | Chạy & quản lý container ở quy mô cluster |
| Cân bằng tải | AWS ALB | Đưa ứng dụng ra Internet |
| CI/CD | Jenkins | Tự động Build -> Push -> Deploy -> Smoke Test |
| DNS & HTTPS | Route53 + ACM | Tên miền + chứng chỉ SSL |

## Cấu trúc thư mục

```
strapi-cms/            # Source Strapi (CMS)
  ├─ src/ config/ database/   # Mã nguồn Strapi (content-type Article...)
  ├─ Dockerfile              # Multi-stage, non-root user, cổng 1337
  ├─ Jenkinsfile            # Pipeline CI/CD (Checkout -> Build&Push -> Deploy -> Smoke Test)
  ├─ .env.example          # Mẫu biến môi trường (KHÔNG commit .env thật)
  └─ k8s/                  # Manifest K8s (Strapi Deployment/Service, Ingress ALB, values Postgres)
frontend/               # Source Frontend (Next.js 14, App Router)
  ├─ app/                  # layout.js + page.js (SSR đọc API Strapi)
  ├─ Dockerfile            # Multi-stage, Next.js standalone output, cổng 3000
  └─ k8s/                 # Manifest K8s (Frontend Deployment/Service, Ingress ALB)
```

## Build & Deploy lên EKS (tóm tắt)

Thực hiện từ máy bastion có sẵn Docker/aws-cli/kubectl/helm và quyền vào cụm EKS.

```bash
# 1) PostgreSQL (Helm - bitnami). Copy k8s/postgres-values.example.yaml -> postgres-values.yaml, điền mật khẩu.
helm repo add bitnami https://charts.bitnami.com/bitnami
helm install strapi-db bitnami/postgresql -n do2602-lhlong -f strapi-cms/k8s/postgres-values.yaml

# 2) Secret cho Strapi (sinh khóa ngẫu nhiên, KHÔNG commit)
kubectl -n do2602-lhlong create secret generic strapi-secrets \
  --from-literal=APP_KEYS="$(openssl rand -base64 32),$(openssl rand -base64 32)" \
  --from-literal=API_TOKEN_SALT="$(openssl rand -base64 32)" \
  --from-literal=ADMIN_JWT_SECRET="$(openssl rand -base64 32)" \
  --from-literal=TRANSFER_TOKEN_SALT="$(openssl rand -base64 32)" \
  --from-literal=JWT_SECRET="$(openssl rand -base64 32)" \
  --from-literal=ENCRYPTION_KEY="$(openssl rand -base64 32)"

# 3) Build & push image Strapi lên ECR
aws ecr get-login-password --region ap-southeast-1 | docker login --username AWS --password-stdin <acct>.dkr.ecr.ap-southeast-1.amazonaws.com
docker build -t <acct>.dkr.ecr.ap-southeast-1.amazonaws.com/do2602/lhlong:strapi-v1 strapi-cms
docker push <acct>.dkr.ecr.ap-southeast-1.amazonaws.com/do2602/lhlong:strapi-v1

# 4) Deploy Strapi + Frontend + Ingress
kubectl apply -f strapi-cms/k8s/strapi.yaml
kubectl apply -f strapi-cms/k8s/strapi-ingress.yaml
kubectl apply -f frontend/k8s/frontend.yaml
kubectl apply -f frontend/k8s/frontend-ingress.yaml
```

## CI/CD (Jenkins)

Pipeline `strapi-full-deploy-k8s` ([strapi-cms/Jenkinsfile](strapi-cms/Jenkinsfile)) gồm 4 stage:

1. **Checkout** - kéo mã nguồn từ GitHub.
2. **Build & Push** - `docker build` image Strapi (tag theo số build) rồi push lên ECR.
3. **Deploy** - `kubectl set image` + `kubectl rollout status` (rolling update, không đụng DB).
4. **Smoke Test** - gọi lại URL HTTPS public, retry tới khi nhận HTTP 200.

## Ghi chú / giới hạn đã biết

- **Database dùng `emptyDir`** (không bền qua restart pod) do EBS CSI của cụm dùng chung bị SCP tầng Organizations chặn Pod Identity. Đủ cho demo; production cần EBS/RDS bền.
- Strapi Deployment chưa có `readinessProbe` - đây là lý do smoke test lần đầu trả 503/504 (đã xử lý bằng retry). Có thể thêm probe để rolling update zero-downtime.
- Chạy trên tài khoản AWS dùng chung của lớp; app nằm trong namespace `do2602-lhlong`, trên node group riêng `do2602-lhlong-ng` (t3.large) có taint/label `owner=lhlong`.

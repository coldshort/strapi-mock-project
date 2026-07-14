### image1 ###
FROM node:22-alpine AS build

WORKDIR /opt/app

#tools để strapi xử lý ảnh (build-base, python3, vips-dev)
RUN apk add --no-cache build-base python3 vips-dev

#chép danh sách thư viện vào image
COPY package.json package-lock.json ./

#cài các thư viện dựa vào 2 file package trên
RUN npm ci

#chép hết phần còn lại của strapi từ host vào image
COPY . .

#bật chế độ production (chạy thật, tối ưu)
ENV NODE_ENV=production

#dựng giao diện quản trị của strapi
RUN npm run build

### image2 ###
FROM node:22-alpine AS runtime

#cài lại thư viện xử lý ảnh
RUN apk add --no-cache vips-dev

WORKDIR /opt/app
ENV NODE_ENV=production

#lấy toàn bộ kết quả đã build từ image 1 sang
COPY --from=build /opt/app ./

#cấp quyền cho user 'node'
RUN chown -R node:node /opt/app

#switch sang user node
USER node

#strapi chạy ở cổng 1337
EXPOSE 1337

#khởi động Strapi khi container bật lên
CMD ["npm", "run", "start"]
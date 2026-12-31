FROM node:latest
WORKDIR /newapp
COPY . .
EXPOSE 3000
RUN npm install
CMD ["npm", "start"]

import axios from "axios";

const axiosInstance = axios.create({
    baseURL: "http://192.168.51.101:8080/api/v1/",
    headers: {
        "Content-Type": "application/json",
    },
    timeout: 10000,
});

export default axiosInstance;
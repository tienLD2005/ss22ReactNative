
import axiosInstance from "@/utils/axiosInstance";
import { Task, TaskPriority, TaskStatus } from "../types";

// Map tiếng Việt → Enum backend
const priorityMapToApi: Record<TaskPriority, string> = {
    [TaskPriority.High]: "HIGH",
    [TaskPriority.Medium]: "MEDIUM",
    [TaskPriority.Low]: "LOW",
};

const statusMapToApi: Record<TaskStatus, string> = {
    [TaskStatus.Pending]: "PENDING",
    [TaskStatus.Completed]: "COMPLETED",
};


// Lấy danh sách công việc
export const getTasks = async (): Promise<Task[]> => {
    const res = await axiosInstance.get("/tasks");
    return res.data;
};

// Lấy chi tiết công việc
export const getTaskById = async (id: string): Promise<Task> => {
    const res = await axiosInstance.get(`/tasks/${id}`);
    return res.data;
};

// Tạo mới công việc
export const createTask = async (data: Partial<Task>) => {
    const mappedData = {
        ...data,
        priority: data.priority
            ? priorityMapToApi[data.priority as TaskPriority]
            : "LOW",
        status: data.status
            ? statusMapToApi[data.status as TaskStatus]
            : "PENDING",
    };

    const res = await axiosInstance.post("/tasks", mappedData);
    return res.data;
};

// Cập nhật công việc
export const updateTask = async (id: string, data: Partial<Task>) => {
    const mappedData = {
        ...data,
        priority: data.priority
            ? priorityMapToApi[data.priority as TaskPriority]
            : undefined,
        // Không map status vì status được update riêng qua updateTaskStatus
    };

    const res = await axiosInstance.put(`/tasks/${id}`, mappedData);
    return res.data;
};

// Cập nhật trạng thái công việc
export const updateTaskStatus = async (id: string, status: TaskStatus) => {
    const mappedStatus = statusMapToApi[status] || "PENDING";
    const res = await axiosInstance.patch(`/tasks/${id}/status`, {
        status: mappedStatus,
    });
    return res.data;
};


// Xóa công việc
export const deleteTask = async (id: string) => {
    const res = await axiosInstance.delete(`/tasks/${id}`);
    return res.data;
};
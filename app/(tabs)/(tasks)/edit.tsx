import { getTaskById, updateTask } from "@/apis/task.api";
import { yupResolver } from "@hookform/resolvers/yup";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as yup from "yup";
import TaskForm from "../../../components/TaskForm";
import { TaskFormData, TaskPriority } from "../../../types";

// Schema validation
const schema = yup.object().shape({
  name: yup
    .string()
    .required("Tên công việc là bắt buộc")
    .min(3, "Tên phải có ít nhất 3 ký tự"),
  priority: yup.string().oneOf(Object.values(TaskPriority)).required(),
  description: yup.string().default(""),
});

export default function EditTaskScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<TaskFormData>({
    resolver: yupResolver(schema),
    defaultValues: {
      name: "",
      priority: TaskPriority.Medium,
      description: "",
    },
  });

  // Load dữ liệu task từ API
  useEffect(() => {
    const loadTask = async () => {
      if (!params.id) {
        Alert.alert("Lỗi", "Không tìm thấy ID công việc");
        router.back();
        return;
      }

      try {
        setLoading(true);
        const task = await getTaskById(params.id);

        // Map từ API format về TaskPriority enum (tiếng Việt)
        const priorityMapFromApi: Record<string, TaskPriority> = {
          HIGH: TaskPriority.High,
          MEDIUM: TaskPriority.Medium,
          LOW: TaskPriority.Low,
        };

        // Cập nhật form với dữ liệu đã load
        reset({
          name: task.name || "",
          priority: priorityMapFromApi[task.priority as string] || TaskPriority.Medium,
          description: task.description || "",
        });
      } catch (error: any) {
        console.error("Lỗi tải công việc:", error);
        Alert.alert(
          "Lỗi",
          error?.response?.data?.message || "Không thể tải dữ liệu công việc"
        );
        router.back();
      } finally {
        setLoading(false);
      }
    };

    loadTask();
  }, [params.id, reset, router]);

  // Xử lý submit form
  const onSubmit = async (data: TaskFormData) => {
    if (!params.id) {
      Alert.alert("Lỗi", "Không tìm thấy ID công việc");
      return;
    }

    try {
      setSubmitting(true);

      // Gọi API update
      await updateTask(params.id, {
        name: data.name,
        priority: data.priority,
        description: data.description || "",
      });

      Alert.alert("Thành công", "Đã cập nhật công việc", [
        {
          text: "OK",
          onPress: () => router.back(),
        },
      ]);
    } catch (error: any) {
      console.error("Lỗi cập nhật công việc:", error);
      Alert.alert(
        "Lỗi",
        error?.response?.data?.message ||
        "Không thể cập nhật công việc. Vui lòng thử lại."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Đang tải...</Text>
      </View>
    );
  }

  if (!params.id) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Không tìm thấy công việc.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <TaskForm
        control={control}
        errors={errors}
        onSubmit={handleSubmit(onSubmit)}
        isEdit
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: "#666",
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    color: "#FF3B30",
  },
});
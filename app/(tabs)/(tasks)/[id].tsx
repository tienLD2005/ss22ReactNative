// app/(tabs)/(tasks)/[id].tsx
import { getTaskById } from "@/apis/task.api";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Task, TaskPriority, TaskStatus } from "../../../types";

const getPriorityColor = (priority: TaskPriority) => {
  switch (priority) {
    case TaskPriority.High:
      return "#FF3B30";
    case TaskPriority.Medium:
      return "#FF9500";
    case TaskPriority.Low:
      return "#34C759";
    default:
      return "#8E8E93";
  }
};

export default function TaskDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadTask = async () => {
      if (!id) {
        Alert.alert("Lỗi", "Không tìm thấy ID công việc");
        router.back();
        return;
      }

      try {
        setLoading(true);
        const data = await getTaskById(id);

        // Map từ API format về TaskPriority và TaskStatus enum (tiếng Việt)
        const priorityMapFromApi: Record<string, TaskPriority> = {
          HIGH: TaskPriority.High,
          MEDIUM: TaskPriority.Medium,
          LOW: TaskPriority.Low,
        };

        const statusMapFromApi: Record<string, TaskStatus> = {
          PENDING: TaskStatus.Pending,
          COMPLETED: TaskStatus.Completed,
        };

        const mappedTask: Task = {
          ...data,
          priority: priorityMapFromApi[data.priority as string] || TaskPriority.Medium,
          status: statusMapFromApi[data.status as string] || TaskStatus.Pending,
        };

        setTask(mappedTask);
      } catch (error: any) {
        console.error("Lỗi tải chi tiết công việc:", error);
        Alert.alert(
          "Lỗi",
          error?.response?.data?.message || "Không thể tải chi tiết công việc",
          [
            {
              text: "OK",
              onPress: () => router.back(),
            },
          ]
        );
      } finally {
        setLoading(false);
      }
    };

    loadTask();
  }, [id, router]);

  const handleEdit = () => {
    if (!task) return;
    const params = {
      id: task.id,
      name: task.name,
      priority: task.priority,
      description: task.description,
    };
    router.push({ pathname: "/(tabs)/(tasks)/edit", params: params });
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Đang tải...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!task) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Không tìm thấy công việc.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const isCompleted = task.status === TaskStatus.Completed;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View style={styles.titleContainer}>
            <Text style={[styles.title, isCompleted && styles.completedText]}>
              {task.name}
            </Text>
            {isCompleted && (
              <View style={styles.completedBadge}>
                <Ionicons name="checkmark-circle" size={16} color="#34C759" />
                <Text style={styles.completedBadgeText}>Hoàn thành</Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.detailCard}>
          <View style={styles.detailItem}>
            <View style={styles.detailItemLeft}>
              <Ionicons name="flag-outline" size={20} color="#666" />
              <Text style={styles.label}>Độ ưu tiên:</Text>
            </View>
            <View
              style={[
                styles.priorityBadge,
                { backgroundColor: getPriorityColor(task.priority) + "20" },
              ]}
            >
              <Text
                style={[
                  styles.priorityText,
                  { color: getPriorityColor(task.priority) },
                ]}
              >
                {task.priority}
              </Text>
            </View>
          </View>

          <View style={styles.detailItem}>
            <View style={styles.detailItemLeft}>
              <Ionicons
                name={isCompleted ? "checkmark-circle" : "time-outline"}
                size={20}
                color="#666"
              />
              <Text style={styles.label}>Trạng thái:</Text>
            </View>
            <Text
              style={[
                styles.value,
                {
                  color: isCompleted ? "#34C759" : "#FF9500",
                  fontWeight: "600",
                },
              ]}
            >
              {task.status}
            </Text>
          </View>
        </View>

        {task.description && (
          <View style={styles.descriptionCard}>
            <View style={styles.descriptionHeader}>
              <Ionicons name="document-text-outline" size={20} color="#333" />
              <Text style={styles.label}>Mô tả:</Text>
            </View>
            <Text style={styles.descriptionText}>{task.description}</Text>
          </View>
        )}

        {!task.description && (
          <View style={styles.emptyDescription}>
            <Ionicons name="document-text-outline" size={40} color="#ccc" />
            <Text style={styles.emptyDescriptionText}>
              Chưa có mô tả cho công việc này
            </Text>
          </View>
        )}
      </ScrollView>

      <View style={styles.actionBar}>
        <TouchableOpacity
          style={[styles.actionButton, styles.editButton]}
          onPress={handleEdit}
        >
          <Ionicons name="pencil" size={20} color="#007AFF" />
          <Text style={styles.editButtonText}>Chỉnh sửa</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f4f4f8",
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
    textAlign: "center",
    fontSize: 18,
    color: "#FF3B30",
  },
  content: {
    padding: 16,
    paddingBottom: 100,
  },
  header: {
    marginBottom: 16,
  },
  titleContainer: {
    marginBottom: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#111",
    marginBottom: 8,
  },
  completedText: {
    textDecorationLine: "line-through",
    color: "#8E8E93",
  },
  completedBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#34C75920",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    alignSelf: "flex-start",
  },
  completedBadgeText: {
    color: "#34C759",
    fontWeight: "600",
    fontSize: 14,
    marginLeft: 4,
  },
  detailCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  detailItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
  },
  detailItemLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  label: {
    fontSize: 16,
    color: "#666",
    fontWeight: "500",
    marginLeft: 8,
  },
  value: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
  priorityBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  priorityText: {
    fontSize: 14,
    fontWeight: "600",
  },
  descriptionCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  descriptionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  descriptionText: {
    fontSize: 15,
    color: "#333",
    lineHeight: 24,
  },
  emptyDescription: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 32,
    alignItems: "center",
    justifyContent: "center",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  emptyDescriptionText: {
    marginTop: 12,
    fontSize: 14,
    color: "#999",
    textAlign: "center",
  },
  actionBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "#fff",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderTopColor: "#eee",
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 8,
  },
  editButton: {
    backgroundColor: "#007AFF20",
  },
  editButtonText: {
    color: "#007AFF",
    fontWeight: "600",
    fontSize: 16,
    marginLeft: 8,
  },
});
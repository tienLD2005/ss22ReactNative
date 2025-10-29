import { Ionicons } from "@expo/vector-icons";
import { yupResolver } from "@hookform/resolvers/yup";
import { useFocusEffect } from "@react-navigation/native";
import { useNavigation, useRouter } from "expo-router";
import React, { useCallback, useLayoutEffect, useState } from "react";
import { useForm } from "react-hook-form";
import {
  ActivityIndicator,
  Alert,
  Button,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import * as yup from "yup";

import { createTask, deleteTask, getTasks, updateTaskStatus } from "@/apis/task.api";
import { SafeAreaView } from "react-native-safe-area-context";
import TaskForm from "../../../components/TaskForm";
import TaskListItem from "../../../components/TaskListItem";
import { Task, TaskFormData, TaskPriority, TaskStatus } from "../../../types";

export default function TaskListScreen() {
  const navigation = useNavigation();
  const router = useRouter();

  // State để quản lý dữ liệu (giả lập) và modal
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [addModalVisible, setAddModalVisible] = useState(false);

  // Validation schema cho form thêm mới
  const schema = yup.object().shape({
    name: yup
      .string()
      .required("Tên công việc là bắt buộc")
      .min(3, "Tên phải có ít nhất 3 ký tự"),
    priority: yup.string().oneOf(Object.values(TaskPriority)).required(),
    description: yup.string().default(""),
  });

  // Form hook cho thêm mới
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

  // Thêm nút "Thêm mới" (+) vào header
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity onPress={() => setAddModalVisible(true)}>
          <Ionicons
            name="add-circle"
            size={30}
            color="#007AFF"
            style={{ marginRight: 15 }}
          />
        </TouchableOpacity>
      ),
    });
  }, [navigation]);

  // --- Các hàm xử lý giao diện (không xử lý logic thật) ---

  // --- Gọi API lấy danh sách ---
  const fetchTasks = async () => {
    try {
      setLoading(true);
      const data = await getTasks();

      // Map từ API format về tiếng Việt cho UI
      const priorityMapFromApi: Record<string, TaskPriority> = {
        "HIGH": TaskPriority.High,
        "MEDIUM": TaskPriority.Medium,
        "LOW": TaskPriority.Low,
      };

      const statusMapFromApi: Record<string, TaskStatus> = {
        "PENDING": TaskStatus.Pending,
        "COMPLETED": TaskStatus.Completed,
      };

      const mapped = data.map((task: any) => ({
        ...task,
        priority: priorityMapFromApi[task.priority] || TaskPriority.Medium,
        status: statusMapFromApi[task.status] || TaskStatus.Pending,
      }));

      setTasks(mapped);
    } catch (err) {
      console.error("Lỗi tải danh sách:", err);
    } finally {
      setLoading(false);
    }
  };


  // Load dữ liệu khi màn hình được focus (khi quay lại từ edit screen)
  useFocusEffect(
    useCallback(() => {
      fetchTasks();
    }, [])
  );


  // --- Cập nhật trạng thái ---
  const handleToggleStatus = async (id: string, currentStatus: TaskStatus) => {
    try {
      const newStatus =
        currentStatus === TaskStatus.Completed
          ? TaskStatus.Pending
          : TaskStatus.Completed;

      await updateTaskStatus(id, newStatus);
      await fetchTasks();
    } catch (error) {
      console.error("Lỗi cập nhật trạng thái:", error);
    }
  };


  // --- Thêm mới công việc ---
  const handleAddTask = async (data: TaskFormData) => {
    try {
      // data.priority đã là TaskPriority enum (tiếng Việt: "Cao", "Trung bình", "Thấp")
      // Hàm createTask sẽ tự động map sang API format ("HIGH", "MEDIUM", "LOW")
      await createTask({
        name: data.name,
        priority: data.priority,
        description: data.description || "",
        status: TaskStatus.Pending,
      });

      setAddModalVisible(false);
      reset();
      await fetchTasks();

      Alert.alert("Thành công", "Đã thêm công việc mới");
    } catch (error: any) {
      console.error("Lỗi thêm công việc:", error);
      Alert.alert(
        "Lỗi",
        error?.response?.data?.message ||
        "Không thể thêm công việc. Vui lòng thử lại."
      );
    }
  };


  // --- Xoá công việc ---
  const openDeleteModal = (id: string) => {
    setSelectedTaskId(id);
    setModalVisible(true);
  };

  const handleDeleteTask = async () => {
    if (!selectedTaskId) return;
    try {
      await deleteTask(selectedTaskId);
      await fetchTasks();
    } catch (error) {
      console.error("Lỗi xoá:", error);
    } finally {
      setModalVisible(false);
      setSelectedTaskId(null);
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={tasks}
        renderItem={({ item }) => (
          <TaskListItem
            task={item}
            onToggleStatus={() => handleToggleStatus(item.id, item.status)}
            onDelete={() => openDeleteModal(item.id)}
          />
        )}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={{ paddingBottom: 20 }}
      />

      {/* Modal thêm mới công việc */}
      <Modal
        animationType="slide"
        transparent={false}
        visible={addModalVisible}
        onRequestClose={() => {
          setAddModalVisible(false);
          reset();
        }}
      >
        <SafeAreaView style={styles.modalFormContainer}>
          <View style={styles.modalFormHeader}>
            <Text style={styles.modalFormTitle}>Thêm mới công việc</Text>
            <TouchableOpacity
              onPress={() => {
                setAddModalVisible(false);
                reset();
              }}
            >
              <Ionicons name="close" size={28} color="#333" />
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.modalFormContent}>
            <TaskForm
              control={control}
              errors={errors}
              onSubmit={handleSubmit(handleAddTask)}
            />
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Modal xác nhận xóa */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalView}>
            <Text style={styles.modalText}>
              Bạn có chắc chắn muốn xóa công việc này?
            </Text>
            <View style={styles.modalButtons}>
              <Button title="Hủy" onPress={() => setModalVisible(false)} />
              <Pressable style={styles.deleteButton} onPress={handleDeleteTask}>
                <Text style={styles.deleteButtonText}>Xóa</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// ... (Styles cho màn hình List và Modal)
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f4f4f8",
  },
  modalContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  modalView: {
    margin: 20,
    backgroundColor: "white",
    borderRadius: 20,
    padding: 35,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalText: {
    marginBottom: 20,
    textAlign: "center",
    fontSize: 16,
  },
  modalButtons: {
    flexDirection: "row",
    justifyContent: "space-around",
    width: "100%",
  },
  deleteButton: {
    backgroundColor: "red",
    borderRadius: 5,
    paddingVertical: 10,
    paddingHorizontal: 20,
    elevation: 2,
    marginLeft: 15,
  },
  deleteButtonText: {
    color: "white",
    fontWeight: "bold",
    textAlign: "center",
  },
  modalFormContainer: {
    flex: 1,
    backgroundColor: "#fff",
  },
  modalFormHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#ddd",
  },
  modalFormTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
  },
  modalFormContent: {
    flex: 1,
  },
});
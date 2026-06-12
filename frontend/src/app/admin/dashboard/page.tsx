"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Users, 
  Layers, 
  BarChart3, 
  Trash2, 
  Eye, 
  LogOut, 
  BrainCircuit, 
  Search, 
  Settings, 
  Sliders, 
  Activity, 
  X, 
  FileText,
  GraduationCap,
  CheckCircle,
  Archive,
  RefreshCw,
  Play,
  Calendar,
  Award,
  FileCode,
  ShieldAlert,
  BookOpen,
  ArrowLeft,
  AlertCircle,
  Check,
  ExternalLink,
  Lock,
  Clock,
  FolderOpen,
  Loader2,
  BookOpenCheck,
  Plus
} from "lucide-react";
import { API_BASE_URL } from "../../config";

interface EvaluationScores {
  technical: number;
  communication: number;
  confidence: number;
  problem_solving: number;
  overall: number;
}

interface EvaluationRecord {
  id: number;
  user_id: number;
  username: string;
  mode: string;
  overall: number;
  technical: number;
  communication: number;
  confidence: number;
  problem_solving: number;
  transcript: any[];
  evaluation_data: any;
  created_at: string;
}

export default function AdminDashboard() {
  const router = useRouter();
  
  // States
  const [adminUser, setAdminUser] = useState<any>(null);
  const [metrics, setMetrics] = useState<any>({
    total_interviews: 0,
    total_candidates: 0,
    averages: { overall: 0, technical: 0, communication: 0, confidence: 0, problem_solving: 0 }
  });
  const [candidates, setCandidates] = useState<EvaluationRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRecord, setSelectedRecord] = useState<EvaluationRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [promptTemp, setPromptTemp] = useState(0.7);
  const [systemPrompt, setSystemPrompt] = useState(
    "You are a Senior Technical Interviewer assessing candidates on technical coding, architecture, confidence, and filler-word flags..."
  );

  // Coding Exams Tab States
  const [activeTab, setActiveTab] = useState<"simulations" | "exams" | "mentor_management" | "assignment_history" | "course_deletion">("simulations");
  const [exams, setExams] = useState<any[]>([]);
  const [latestEndedExam, setLatestEndedExam] = useState<any | null>(null);
  const [archivedExams, setArchivedExams] = useState<any[]>([]);
  const [activeReviewExam, setActiveReviewExam] = useState<any | null>(null);
  const [reviewSubmissions, setReviewSubmissions] = useState<any[]>([]);
  const [selectedExamSubmission, setSelectedExamSubmission] = useState<any | null>(null);
  const [gradingScore, setGradingScore] = useState<string>("");
  const [gradingFeedback, setGradingFeedback] = useState<string>("");
  const [submittingGrade, setSubmittingGrade] = useState<boolean>(false);
  const [loadingExamsData, setLoadingExamsData] = useState<boolean>(false);
  const [actionLoadingExamId, setActionLoadingExamId] = useState<string | null>(null);
  const [violations, setViolations] = useState<any[]>([]);

  // Mentor Management States
  const [allCourses, setAllCourses] = useState<any[]>([]);
  const [allMentors, setAllMentors] = useState<any[]>([]);
  const [availableMentors, setAvailableMentors] = useState<any[]>([]);
  const [courseAssignments, setCourseAssignments] = useState<Record<number, any[]>>({});
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedAssignCourseId, setSelectedAssignCourseId] = useState("");
  const [selectedAssignMentorId, setSelectedAssignMentorId] = useState("");
  const [assigning, setAssigning] = useState(false);
  const [loadingAssignments, setLoadingAssignments] = useState(false);

  // Course Deletion States
  const [deletionLogs, setDeletionLogs] = useState<any[]>([]);
  const [deletionLogPage, setDeletionLogPage] = useState(1);
  const [deletionLogPages, setDeletionLogPages] = useState(0);
  const [deletionLogTotal, setDeletionLogTotal] = useState(0);
  const [loadingDeletionLogs, setLoadingDeletionLogs] = useState(false);
  
  // Deletion Multi-Step Workflow States
  const [deletionSummary, setDeletionSummary] = useState<any | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [showDeleteWorkflow, setShowDeleteWorkflow] = useState<boolean>(false);
  const [deleteStep, setDeleteStep] = useState<number>(1);
  const [selectedDeleteCourse, setSelectedDeleteCourse] = useState<any | null>(null);
  const [confirmDeleteText, setConfirmDeleteText] = useState("");
  const [confirmDeletePassword, setConfirmDeletePassword] = useState("");
  const [submittingDelete, setSubmittingDelete] = useState(false);
  const [deleteErrorMessage, setDeleteErrorMessage] = useState("");
  
  // Restore / Purge States
  const [showPasswordConfirmModal, setShowPasswordConfirmModal] = useState<boolean>(false);
  const [passwordConfirmAction, setPasswordConfirmAction] = useState<"restore" | "purge" | null>(null);
  const [selectedActionCourse, setSelectedActionCourse] = useState<any | null>(null);
  const [confirmActionPassword, setConfirmActionPassword] = useState("");
  const [submittingAction, setSubmittingAction] = useState(false);
  const [actionErrorMessage, setActionErrorMessage] = useState("");

  // Search/Filter, Toast, and Confirm modal states
  const [courseSearchQuery, setCourseSearchQuery] = useState("");
  const [logSearchQuery, setLogSearchQuery] = useState("");
  const [toasts, setToasts] = useState<Array<{ id: string; message: string; type: "success" | "error" | "info" }>>([]);
  const [confirmModal, setConfirmModal] = useState<{
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  const showToast = (message: string, type: "success" | "error" | "info" = "success") => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const selectExamForReview = (ex: any) => {
    setSelectedExamSubmission(null);
    setReviewSubmissions([]);
    setGradingScore("");
    setGradingFeedback("");
    setActiveReviewExam(ex);
    if (adminUser) {
      fetchSubmissions(ex.id, ex.exam_type, adminUser.id);
    }
  };

  // Pagination states for audit logs
  const [assignmentLogs, setAssignmentLogs] = useState<any[]>([]);
  const [logPage, setLogPage] = useState(1);
  const [logLimit] = useState(10); // Limit of 10 for paginated logs display
  const [logPages, setLogPages] = useState(0);
  const [logTotal, setLogTotal] = useState(0);
  const [loadingLogs, setLoadingLogs] = useState(false);

  // Fetch available mentors reactively when modal is open and course changes
  useEffect(() => {
    if (showAssignModal && selectedAssignCourseId && adminUser) {
      fetch(`${API_BASE_URL}/api/admin/courses/${selectedAssignCourseId}/available-mentors?admin_id=${adminUser.id}`)
        .then(r => r.json())
        .then(data => {
          setAvailableMentors(Array.isArray(data) ? data : []);
        })
        .catch(err => console.error("Error fetching available mentors:", err));
    } else {
      setAvailableMentors([]);
    }
  }, [selectedAssignCourseId, showAssignModal, adminUser]);

  const fetchMentorManagementData = async (adminId: number) => {
    try {
      setLoadingAssignments(true);
      const coursesRes = await fetch(`${API_BASE_URL}/api/admin/courses?admin_id=${adminId}`);
      if (coursesRes.ok) {
        const coursesData = await coursesRes.json();
        setAllCourses(coursesData);
        
        // Fetch assignments for each course
        const assignments: Record<number, any[]> = {};
        await Promise.all(
          coursesData.map(async (c: any) => {
            const res = await fetch(`${API_BASE_URL}/api/admin/courses/${c.id}/mentors?admin_id=${adminId}`);
            if (res.ok) {
              assignments[c.id] = await res.json();
            }
          })
        );
        setCourseAssignments(assignments);
      }

      // Fetch all mentors
      const mentorsRes = await fetch(`${API_BASE_URL}/api/admin/mentors?admin_id=${adminId}`);
      if (mentorsRes.ok) {
        setAllMentors(await mentorsRes.json());
      }
    } catch (err) {
      console.error("Error loading assignments:", err);
    } finally {
      setLoadingAssignments(false);
    }
  };

  const fetchAssignmentLogs = async (adminId: number, page: number) => {
    try {
      setLoadingLogs(true);
      const res = await fetch(`${API_BASE_URL}/api/admin/mentor-assignment-events?admin_id=${adminId}&page=${page}&limit=${logLimit}`);
      if (res.ok) {
        const data = await res.json();
        setAssignmentLogs(data.items || []);
        setLogPages(data.pages || 0);
        setLogTotal(data.total || 0);
        setLogPage(data.page || 1);
      }
    } catch (err) {
      console.error("Error loading logs:", err);
    } finally {
      setLoadingLogs(false);
    }
  };

  const fetchDeletionLogs = async (page: number) => {
    if (!adminUser) return;
    try {
      setLoadingDeletionLogs(true);
      const res = await fetch(`${API_BASE_URL}/api/admin/course-deletion-events?admin_id=${adminUser.id}&page=${page}&limit=10`);
      if (res.ok) {
        const data = await res.json();
        setDeletionLogs(data.events || []);
        setDeletionLogPages(data.pages || 0);
        setDeletionLogTotal(data.total || 0);
        setDeletionLogPage(data.page || 1);
      }
    } catch (err) {
      console.error("Error loading deletion logs:", err);
    } finally {
      setLoadingDeletionLogs(false);
    }
  };

  const openDeleteWorkflow = async (course: any) => {
    setSelectedDeleteCourse(course);
    setDeleteStep(1);
    setConfirmDeleteText("");
    setConfirmDeletePassword("");
    setDeleteErrorMessage("");
    setShowDeleteWorkflow(true);
    setDeletionSummary(null);
    
    if (!adminUser) return;
    try {
      setLoadingSummary(true);
      const res = await fetch(`${API_BASE_URL}/api/admin/courses/${course.id}/deletion-summary?admin_id=${adminUser.id}`);
      if (res.ok) {
        const data = await res.json();
        setDeletionSummary(data);
      } else {
        const errData = await res.json();
        setDeleteErrorMessage(errData.message || "Failed to load deletion summary.");
      }
    } catch (err) {
      console.error("Error fetching summary:", err);
      setDeleteErrorMessage("Connection error loading summary.");
    } finally {
      setLoadingSummary(false);
    }
  };

  const executeDeleteCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminUser || !selectedDeleteCourse) return;
    setSubmittingDelete(true);
    setDeleteErrorMessage("");
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/courses/${selectedDeleteCourse.id}/delete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          admin_id: adminUser.id,
          password: confirmDeletePassword
        })
      });
      const data = await res.json();
      if (res.ok || data.status === "success") {
        showToast(data.message || "Course successfully soft-deleted.", "success");
        setShowDeleteWorkflow(false);
        fetchMentorManagementData(adminUser.id);
        fetchDeletionLogs(1);
      } else {
        setDeleteErrorMessage(data.message || "Failed to delete course.");
        showToast(data.message || "Failed to delete course.", "error");
      }
    } catch (err) {
      console.error("Error deleting course:", err);
      setDeleteErrorMessage("Network error deleting course.");
    } finally {
      setSubmittingDelete(false);
    }
  };

  const handleActionClick = (course: any, action: "restore" | "purge") => {
    setSelectedActionCourse(course);
    setPasswordConfirmAction(action);
    setConfirmActionPassword("");
    setActionErrorMessage("");
    setShowPasswordConfirmModal(true);
  };

  const executeActionWithPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminUser || !selectedActionCourse || !passwordConfirmAction) return;
    setSubmittingAction(true);
    setActionErrorMessage("");
    try {
      if (passwordConfirmAction === "restore") {
        const res = await fetch(`${API_BASE_URL}/api/admin/courses/${selectedActionCourse.id}/restore`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            admin_id: adminUser.id,
            password: confirmActionPassword
          })
        });
        const data = await res.json();
        if (res.ok || data.status === "success") {
          showToast(data.message || "Course successfully restored.", "success");
          setShowPasswordConfirmModal(false);
          fetchMentorManagementData(adminUser.id);
          fetchDeletionLogs(1);
        } else {
          setActionErrorMessage(data.message || "Failed to restore course.");
          showToast(data.message || "Failed to restore course.", "error");
        }
      } else if (passwordConfirmAction === "purge") {
        const res = await fetch(
          `${API_BASE_URL}/api/admin/courses/${selectedActionCourse.id}/purge?admin_id=${adminUser.id}&password=${encodeURIComponent(confirmActionPassword)}`,
          { method: "DELETE" }
        );
        const data = await res.json();
        if (res.ok || data.status === "success") {
          showToast(data.message || "Course permanently purged.", "success");
          setShowPasswordConfirmModal(false);
          fetchMentorManagementData(adminUser.id);
          fetchDeletionLogs(1);
        } else {
          setActionErrorMessage(data.message || "Failed to purge course.");
          showToast(data.message || "Failed to purge course.", "error");
        }
      }
    } catch (err) {
      console.error("Error executing action:", err);
      setActionErrorMessage("Network error executing action.");
    } finally {
      setSubmittingAction(false);
    }
  };

  useEffect(() => {
    if (adminUser && activeTab === "mentor_management") {
      fetchMentorManagementData(adminUser.id);
      fetchAssignmentLogs(adminUser.id, 1);
    } else if (adminUser && activeTab === "assignment_history") {
      fetchAssignmentLogs(adminUser.id, 1);
    } else if (adminUser && activeTab === "course_deletion") {
      fetchMentorManagementData(adminUser.id);
      fetchDeletionLogs(1);
    }
  }, [activeTab, adminUser]);

  const handleAssignMentor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminUser || !selectedAssignCourseId || !selectedAssignMentorId) return;
    setAssigning(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/courses/assign-mentor`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          admin_id: adminUser.id,
          mentor_id: Number(selectedAssignMentorId),
          course_id: Number(selectedAssignCourseId)
        })
      });
      const data = await res.json();
      if (res.ok || data.success) {
        showToast(data.message || "Mentor assigned successfully!", "success");
        setShowAssignModal(false);
        setSelectedAssignCourseId("");
        setSelectedAssignMentorId("");
        fetchMentorManagementData(adminUser.id);
        fetchAssignmentLogs(adminUser.id, 1);
      } else {
        showToast(data.message || data.detail || "Failed to assign mentor.", "error");
      }
    } catch (err) {
      console.error("Error assigning:", err);
      showToast("Error assigning mentor.", "error");
    } finally {
      setAssigning(false);
    }
  };

  const executeRemoveMentor = async (courseId: number, mentorId: number) => {
    if (!adminUser) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/courses/${courseId}/mentor/${mentorId}?admin_id=${adminUser.id}`, {
        method: "DELETE"
      });
      const data = await res.json();
      if (res.ok || data.success) {
        showToast(data.message || "Mentor removed successfully!", "success");
        fetchMentorManagementData(adminUser.id);
        fetchAssignmentLogs(adminUser.id, 1);
      } else {
        showToast(data.message || data.detail || "Failed to remove mentor.", "error");
      }
    } catch (err) {
      console.error("Error removing:", err);
      showToast("Error removing mentor.", "error");
    }
  };

  const handleRemoveMentorClick = (courseId: number, mentorId: number, mentorName: string, courseTitle: string) => {
    setConfirmModal({
      title: "Remove Mentor",
      message: `Are you sure you want to remove ${mentorName} from "${courseTitle}"?`,
      onConfirm: () => {
        executeRemoveMentor(courseId, mentorId);
      }
    });
  };

  const renderStatusBadge = (status: string) => {
    let badgeStyle = "bg-zinc-800 text-zinc-400 border border-white/5";
    let badgeText = "⚫ Archived";
    
    if (status === "active") {
      badgeStyle = "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20";
      badgeText = "🟢 Active";
    } else if (status === "ended") {
      badgeStyle = "bg-rose-500/10 text-rose-400 border border-rose-500/20";
      badgeText = "🔴 Ended";
    }
    
    return (
      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 shrink-0 ${badgeStyle}`}>
        {badgeText}
      </span>
    );
  };

  // Authenticate admin/mentor on mount
  useEffect(() => {
    const adminSession = localStorage.getItem("hiremind_admin");
    const userSession = localStorage.getItem("hiremind_user");
    
    let activeUser = null;
    if (adminSession) {
      activeUser = JSON.parse(adminSession);
    } else if (userSession) {
      const parsed = JSON.parse(userSession);
      if (parsed.role === "candidate") {
        router.push("/learning");
        return;
      }
      if (parsed.role === "mentor" || parsed.role === "admin") {
        activeUser = parsed;
      }
    }
    
    if (!activeUser) {
      router.push("/admin/login");
      return;
    }
    
    setAdminUser(activeUser);
    
    if (activeUser.role === "mentor") {
      setActiveTab("exams");
      fetchExamsData(activeUser.id);
    } else {
      fetchDashboardData();
      fetchExamsData(activeUser.id);
    }
  }, [router]);

  const fetchExamsData = async (mentorId: number) => {
    try {
      setLoadingExamsData(true);
      // 1. Fetch all course exams
      const examsRes = await fetch(`${API_BASE_URL}/api/mentor/exams?mentor_id=${mentorId}`);
      if (examsRes.ok) {
        const examsData = await examsRes.json();
        setExams(examsData);
      }

      // 2. Fetch dashboard (latest ended + archived list)
      const dashRes = await fetch(`${API_BASE_URL}/api/mentor/exams/dashboard?mentor_id=${mentorId}`);
      if (dashRes.ok) {
        const dashData = await dashRes.json();
        if (dashData.status === "success") {
          setLatestEndedExam(dashData.latest_ended_exam);
          setArchivedExams(dashData.archived_exams || []);
          
          // Default selection to latest ended exam
          if (dashData.latest_ended_exam) {
            setActiveReviewExam(dashData.latest_ended_exam);
            fetchSubmissions(dashData.latest_ended_exam.id, dashData.latest_ended_exam.exam_type, mentorId);
          }
        }
      }

      // 3. Fetch violations for webcam / gaze player
      const viosRes = await fetch(`${API_BASE_URL}/api/mentor/violations`);
      if (viosRes.ok) {
        setViolations(await viosRes.json());
      }
    } catch (err) {
      console.error("Error fetching exams data:", err);
    } finally {
      setLoadingExamsData(false);
    }
  };

  const fetchSubmissions = async (examId: number, examType: string, mentorId: number) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/mentor/exams/${examId}/submissions?exam_type=${examType}&mentor_id=${mentorId}`);
      if (res.ok) {
        const data = await res.json();
        if (data.status === "success") {
          setReviewSubmissions(data.submissions || []);
        }
      }
    } catch (err) {
      console.error("Error fetching submissions:", err);
    }
  };

  const handleExamAction = async (examId: number, examType: string, action: "end" | "reopen" | "archive") => {
    if (!adminUser) return;
    const actionKey = `${action}-${examId}-${examType}`;
    setActionLoadingExamId(actionKey);
    try {
      const endpoint = examType === "final"
        ? `${API_BASE_URL}/api/mentor/final-exams/${examId}/${action}`
        : `${API_BASE_URL}/api/mentor/exams/${examId}/${action}`;
        
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mentor_id: adminUser.id })
      });
      
      if (res.ok) {
        showToast(`Exam successfully ${action === "end" ? "ended" : action === "reopen" ? "reopened" : "archived"}.`, "success");
        // Refresh exams lists
        await fetchExamsData(adminUser.id);
        
        // If the active review exam was affected, update its status
        if (activeReviewExam && activeReviewExam.id === examId && activeReviewExam.exam_type === examType) {
          setActiveReviewExam((prev: any) => prev ? {
            ...prev,
            status: action === "end" ? "ended" : action === "reopen" ? "active" : "archived"
          } : null);
        }
      } else {
        const err = await res.json();
        showToast(err.detail || `Failed to perform ${action} action.`, "error");
      }
    } catch (err) {
      console.error(err);
      showToast("Network error. Action failed.", "error");
    } finally {
      setActionLoadingExamId(null);
    }
  };

  const handleGradeSubmission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExamSubmission || submittingGrade || !adminUser) return;
    
    const scoreVal = Number(gradingScore);
    if (isNaN(scoreVal) || scoreVal < 0 || scoreVal > 100) {
      showToast("Please enter a valid score between 0 and 100.", "error");
      return;
    }
    
    setSubmittingGrade(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/mentor/submissions/${selectedExamSubmission.id}/score`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mentor_score: scoreVal,
          feedback: gradingFeedback,
          mentor_id: adminUser.id
        })
      });
      
      if (res.ok) {
        showToast("Submission graded and reviewed successfully!", "success");
        
        // Acknowledge associated proctoring violation if it exists
        const associatedViolation = violations.find(
          (v) => v.user_id === selectedExamSubmission.user_id && v.course_id === selectedExamSubmission.course_id
        );
        if (associatedViolation) {
          try {
            await fetch(`${API_BASE_URL}/api/mentor/violations/${associatedViolation.id}/acknowledge`, {
              method: "POST"
            });
            setViolations((prev) => prev.filter(v => v.id !== associatedViolation.id));
          } catch (vErr) {
            console.error("Error acknowledging violation:", vErr);
          }
        }

        setSelectedExamSubmission(null);
        setGradingScore("");
        setGradingFeedback("");
        
        if (activeReviewExam) {
          fetchSubmissions(activeReviewExam.id, activeReviewExam.exam_type, adminUser.id);
        }
      } else {
        const err = await res.json();
        showToast(err.detail || "Failed to grade submission.", "error");
      }
    } catch (err) {
      console.error(err);
      showToast("Connection error. Failed to grade submission.", "error");
    } finally {
      setSubmittingGrade(false);
    }
  };



  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      // Fetch metrics
      const metricsRes = await fetch(`${API_BASE_URL}/api/admin/metrics`);
      const metricsData = await metricsRes.json();
      if (metricsRes.ok) setMetrics(metricsData);

      // Fetch candidates log
      const candidatesRes = await fetch(`${API_BASE_URL}/api/admin/candidates`);
      const candidatesData = await candidatesRes.json();
      if (candidatesRes.ok) setCandidates(candidatesData);

    } catch (err) {
      console.error("Error loading admin data: ", err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("hiremind_admin");
    localStorage.removeItem("hiremind_user");
    router.push("/");
  };

  const executeDeleteRecord = async (id: number) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/evaluation/${id}`, {
        method: "DELETE"
      });
      if (res.ok) {
        setCandidates(candidates.filter(c => c.id !== id));
        showToast("Candidate evaluation run successfully deleted.", "success");
        // Refresh metrics
        const metricsRes = await fetch(`${API_BASE_URL}/api/admin/metrics`);
        const metricsData = await metricsRes.json();
        if (metricsRes.ok) setMetrics(metricsData);
      } else {
        const err = await res.json();
        showToast(`Error: ${err.detail}`, "error");
      }
    } catch (e) {
      console.error(e);
      showToast("Error deleting evaluation run.", "error");
    }
  };

  const handleDeleteRecord = (id: number, username: string) => {
    setConfirmModal({
      title: "Delete Candidate Run",
      message: `Are you sure you want to permanently delete the candidate evaluation run for "${username}"?`,
      onConfirm: () => {
        executeDeleteRecord(id);
      }
    });
  };

  // Filter candidates log
  const filteredCandidates = candidates.filter(
    (c) =>
      c.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.mode.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // SVG Radar grid formulas
  const center = 170;
  const radius = 80;
  const dimensions = [
    { key: "technical", label: "Technical Skill" },
    { key: "communication", label: "Communication" },
    { key: "confidence", label: "Confidence" },
    { key: "problem_solving", label: "Problem Solving" },
    { key: "overall", label: "Overall" },
  ];

  const getCoordinates = (scores: any, offsetMultiplier = 1) => {
    const keys = ["technical", "communication", "confidence", "problem_solving", "overall"];
    return keys.map((key, i) => {
      const angle = (i * 72 - 90) * (Math.PI / 180);
      const val = scores ? (scores[key] || 0) : 0;
      const dist = (val / 100) * radius * offsetMultiplier;
      return {
        x: center + dist * Math.cos(angle),
        y: center + dist * Math.sin(angle),
      };
    });
  };

  if (!adminUser) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-zinc-500 uppercase tracking-widest font-semibold">Authenticating...</p>
        </div>
      </div>
    );
  }

  const isEligibleForPurge = (deletedAtStr: string | null) => {
    if (!deletedAtStr) return true;
    const deletedAt = new Date(deletedAtStr);
    const now = new Date();
    const diffTime = deletedAt.getTime() + 30 * 24 * 60 * 60 * 1000 - now.getTime();
    return diffTime <= 0;
  };

  const getPurgeCountdownText = (deletedAtStr: string | null) => {
    if (!deletedAtStr) return "Eligible For Purge";
    const deletedAt = new Date(deletedAtStr);
    const now = new Date();
    const diffTime = deletedAt.getTime() + 30 * 24 * 60 * 60 * 1000 - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    if (diffDays <= 0) {
      return "Eligible For Purge";
    }
    return `Purge Available In: ${diffDays} Day${diffDays > 1 ? 's' : ''}`;
  };

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-zinc-950 text-white overflow-x-hidden">
      {/* Header bar */}
      <header className="sticky top-0 z-40 bg-zinc-950/75 backdrop-blur-md border-b border-white/5 px-4 sm:px-6 py-4 flex flex-col md:flex-row flex-wrap gap-4 items-center justify-between">
        {/* Left Section: Portal badge and Security Access Level grouped */}
        <div className="flex items-center gap-3 w-full md:w-auto md:flex-1 justify-center md:justify-start">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-red-600 to-amber-600 flex items-center justify-center text-white shrink-0">
            <BrainCircuit className="w-6 h-6 animate-pulse" />
          </div>
          <div className="flex flex-col">
            <h1 className="text-base sm:text-lg font-bold text-white tracking-tight flex flex-wrap items-center gap-1.5 leading-none">
              HireMind 
              <span className="text-red-500 font-light text-xs bg-red-500/10 px-2 py-0.5 rounded border border-red-500/20 uppercase tracking-widest leading-none">
                {adminUser?.role === "admin" ? "Admin Portal" : "Mentor Portal"}
              </span>
            </h1>
            <span className="text-[10px] text-zinc-500 font-medium mt-1">
              Security Access Level: <span className="font-bold text-zinc-400">{adminUser?.role === "admin" ? "root" : "Course Mentor"}</span>
            </span>
          </div>
        </div>
        
        {/* Center Section: Learning Hub button */}
        <div className="w-full md:w-auto md:flex-1 flex justify-center">
          <button
            onClick={() => router.push("/learning")}
            className="px-4 py-2 bg-zinc-900 border border-white/5 hover:border-violet-500/30 hover:bg-violet-500/10 rounded-xl text-xs font-bold uppercase tracking-wider text-zinc-400 hover:text-violet-400 transition-all flex items-center gap-2 cursor-pointer"
          >
            <GraduationCap className="w-4 h-4 text-violet-400" />
            <span>Learning Hub</span>
          </button>
        </div>

        {/* Right Section: Welcome section and logout */}
        <div className="flex items-center justify-center md:justify-end gap-4 w-full md:w-auto md:flex-1">
          <div className="text-center md:text-right">
            <p className="text-xs font-bold text-zinc-300">Welcome, {adminUser?.username || "Admin"}</p>
            <p className="text-[9px] text-zinc-500">Signed in</p>
          </div>
          <button
            onClick={handleLogout}
            className="px-4 py-2 bg-zinc-900 border border-white/5 hover:border-red-500/30 hover:bg-red-500/10 rounded-xl text-xs font-bold uppercase tracking-wider text-zinc-400 hover:text-red-400 transition-all flex items-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </header>

      {/* Main dashboard content */}
      <main className="flex-1 p-6 md:p-8 max-w-7xl mx-auto w-full space-y-8">
        
        {/* Tab Selection */}
        {adminUser?.role === "admin" && (
          <div className="flex gap-4 border-b border-white/5 pb-4">
            <button
              onClick={() => setActiveTab("simulations")}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === "simulations"
                  ? "bg-red-600 text-white shadow-lg shadow-red-600/15"
                  : "bg-zinc-900 border border-white/5 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Interview Simulations
            </button>
            <button
              onClick={() => setActiveTab("exams")}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === "exams"
                  ? "bg-violet-600 text-white shadow-lg shadow-violet-600/15"
                  : "bg-zinc-900 border border-white/5 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Coding Exams
            </button>
            <button
              onClick={() => setActiveTab("mentor_management")}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === "mentor_management"
                  ? "bg-fuchsia-600 text-white shadow-lg shadow-fuchsia-600/15"
                  : "bg-zinc-900 border border-white/5 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Course Mentor Management
            </button>
            <button
              onClick={() => setActiveTab("assignment_history")}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === "assignment_history"
                  ? "bg-amber-600 text-white shadow-lg shadow-amber-600/15"
                  : "bg-zinc-900 border border-white/5 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Assignment History
            </button>
            <button
              onClick={() => setActiveTab("course_deletion")}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === "course_deletion"
                  ? "bg-rose-600 text-white shadow-lg shadow-rose-600/15"
                  : "bg-zinc-900 border border-white/5 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Course Deletion
            </button>
          </div>
        )}

        {activeTab === "simulations" && adminUser?.role === "admin" && (
          <>
            {/* Metric widgets */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
              <MetricCard 
                icon={<Users className="w-6 h-6 text-red-400" />}
                title="Total Candidates"
                value={metrics.total_candidates}
                sub="Unique candidate logins"
              />
              <MetricCard 
                icon={<Layers className="w-6 h-6 text-amber-400" />}
                title="Interviews Conducted"
                value={metrics.total_interviews}
                sub="Concluded simulations"
              />
              <MetricCard 
                icon={<BarChart3 className="w-6 h-6 text-emerald-400" />}
                title="Average Overall Score"
                value={`${metrics.averages.overall}/100`}
                sub="Global success average"
              />
              <MetricCard 
                icon={<Activity className="w-6 h-6 text-blue-400" />}
                title="Average Technical Index"
                value={`${metrics.averages.technical}%`}
                sub="Tech competency rating"
              />
            </div>

            {/* Dashboard Panels */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* Candidates table card (70% width on large screens) */}
              <div className="lg:col-span-2 glass-card rounded-2xl p-6 border border-white/10 flex flex-col gap-6">
                
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div>
                    <h2 className="text-md font-bold text-white uppercase tracking-wider">Candidate Simulation Logs</h2>
                    <p className="text-xs text-zinc-500 mt-1">Review, monitor, and delete candidate evaluation runs</p>
                  </div>
                  
                  {/* Search */}
                  <div className="relative w-full sm:w-64">
                    <Search className="absolute left-3 w-4 h-4 text-zinc-500 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="search by name or mode..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-zinc-950/80 border border-white/5 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-red-500 transition-colors"
                    />
                  </div>
                </div>

                {loading ? (
                  <div className="flex flex-col items-center justify-center py-20 gap-3">
                    <div className="w-8 h-8 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
                    <p className="text-xs text-zinc-500">Querying candidate tables...</p>
                  </div>
                ) : filteredCandidates.length === 0 ? (
                  <div className="text-center py-20 border border-dashed border-white/5 rounded-2xl bg-zinc-900/10">
                    <p className="text-sm text-zinc-500">No matching simulation records found.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-white/5 text-[10px] text-zinc-500 uppercase tracking-wider">
                          <th className="pb-3 font-semibold">Candidate</th>
                          <th className="pb-3 font-semibold">Mode</th>
                          <th className="pb-3 font-semibold text-center">Overall</th>
                          <th className="pb-3 font-semibold text-center">Tech</th>
                          <th className="pb-3 font-semibold text-center">Comm</th>
                          <th className="pb-3 font-semibold text-center">Date</th>
                          <th className="pb-3 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {filteredCandidates.map((c) => (
                          <tr key={c.id} className="group hover:bg-zinc-900/30 transition-colors">
                            <td className="py-4 font-bold text-white group-hover:text-red-400 transition-colors">{c.username}</td>
                            <td className="py-4 text-zinc-400">{c.mode}</td>
                            <td className="py-4 text-center text-red-400 font-bold">{c.overall}/100</td>
                            <td className="py-4 text-center text-zinc-400">{c.technical}</td>
                            <td className="py-4 text-center text-zinc-400">{c.communication}</td>
                            <td className="py-4 text-center text-zinc-500 text-[10px]">{new Date(c.created_at).toLocaleDateString()}</td>
                            <td className="py-4 text-right flex items-center justify-end gap-2">
                              <button
                                onClick={() => setSelectedRecord(c)}
                                className="p-1.5 rounded-lg bg-zinc-800 border border-white/5 text-zinc-400 hover:text-white hover:bg-zinc-700 transition-all cursor-pointer"
                                title="Inspect Report"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteRecord(c.id, c.username)}
                                className="p-1.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 hover:text-white hover:bg-red-500 transition-all cursor-pointer"
                                title="Delete Run"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Settings panel card (30% width) */}
              <div className="flex flex-col gap-6">
                
                {/* Global configurations */}
                <div className="glass-card rounded-2xl p-6 border border-white/10 flex flex-col gap-5">
                  <div className="flex items-center gap-2 text-red-400">
                    <Settings className="w-5 h-5" />
                    <h3 className="text-xs font-bold uppercase tracking-wider">Evaluation Prompt Settings</h3>
                  </div>
                  
                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between items-center mb-1 text-[10px] font-semibold text-zinc-400">
                        <span>LLM GENERATION TEMPERATURE</span>
                        <span className="text-red-400 font-bold">{promptTemp}</span>
                      </div>
                      <input
                        type="range"
                        min="0.1"
                        max="1.0"
                        step="0.05"
                        value={promptTemp}
                        onChange={(e) => setPromptTemp(parseFloat(e.target.value))}
                        className="w-full accent-red-500 cursor-pointer h-1 rounded bg-zinc-800"
                      />
                    </div>
                    
                    <div>
                      <label className="text-[10px] font-semibold text-zinc-400 block mb-1">SYSTEM PROMPT OVERRIDE</label>
                      <textarea
                        rows={4}
                        value={systemPrompt}
                        onChange={(e) => setSystemPrompt(e.target.value)}
                        className="w-full bg-zinc-950 border border-white/5 rounded-xl p-3 text-xs text-zinc-300 placeholder-zinc-700 focus:outline-none focus:border-red-500 resize-none leading-relaxed"
                      />
                    </div>

                    <button
                      onClick={() => showToast("System evaluation configurations successfully updated globally.", "success")}
                      className="w-full py-2.5 bg-red-600 hover:bg-red-500 text-white text-[10px] font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Sliders className="w-3.5 h-3.5" /> Save Configuration
                    </button>
                  </div>
                </div>

                {/* System Health console */}
                <div className="glass-card rounded-2xl p-6 border border-white/10 flex flex-col gap-4">
                  <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-2">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                    </span>
                    Engine Integrity status
                  </h3>
                  <div className="space-y-2 text-[11px] text-zinc-500">
                    <div className="flex justify-between">
                      <span>SQLite database</span>
                      <span className="text-emerald-400 font-medium">CONNECTED (hiremind.db)</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Gemini API Node</span>
                      <span className="text-emerald-400 font-medium">ONLINE (V2.5 FLASH)</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Active Sessions</span>
                      <span className="text-zinc-300">3 current candidate channels</span>
                    </div>
                  </div>
                </div>

              </div>

            </div>
          </>
        )}

        {activeTab === "exams" && (
          <>

            {/* Coding Exam metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
              <MetricCard 
                icon={<FileCode className="w-6 h-6 text-violet-400" />}
                title="Total Managed Exams"
                value={exams.length}
                sub="Lesson and Final exams configured"
              />
              <MetricCard 
                icon={<Play className="w-6 h-6 text-emerald-400" />}
                title="Active Exams"
                value={exams.filter(e => e.status === "active").length}
                sub="Open for new attempts"
              />
              <MetricCard 
                icon={<Clock className="w-6 h-6 text-rose-400" />}
                title="Ended Exams"
                value={exams.filter(e => e.status === "ended").length}
                sub="Completed & awaiting reviews"
              />
              <MetricCard 
                icon={<Layers className="w-6 h-6 text-amber-400" />}
                title="Active Review Submissions"
                value={reviewSubmissions.length}
                sub="Submissions for current review queue"
              />
            </div>

            {/* Exam Management Console */}
            <div className="glass-card rounded-2xl p-6 border border-white/10 flex flex-col gap-6">
              <div>
                <h2 className="text-md font-bold text-white uppercase tracking-wider">Exam Gating & Lifecycle Management</h2>
                <p className="text-xs text-zinc-500 mt-1">Control active state, view completion metadata, and change testing windows.</p>
              </div>

              {loadingExamsData ? (
                <div className="flex flex-col items-center justify-center py-12 gap-2">
                  <Loader2 className="w-6 h-6 text-violet-500 animate-spin" />
                  <p className="text-xs text-zinc-500">Querying exams logs...</p>
                </div>
              ) : exams.length === 0 ? (
                <div className="text-center py-12 border border-dashed border-white/5 rounded-2xl">
                  <p className="text-sm text-zinc-500">No exams configured in your courses yet.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {exams.map((ex) => {
                    const isActionLoading = actionLoadingExamId?.includes(`${ex.id}-${ex.exam_type}`);
                    const isActive = activeReviewExam?.id === ex.id && activeReviewExam?.exam_type === ex.exam_type;
                    
                    return (
                      <div 
                        key={`${ex.exam_type}-${ex.id}`} 
                        className={`glass-card rounded-2xl p-6 border transition-all flex flex-col gap-4 bg-zinc-900/40 hover:bg-zinc-900/60 ${
                          isActive 
                            ? "border-violet-500/30 ring-1 ring-violet-500/20" 
                            : "border-white/5"
                        }`}
                      >
                        <div className="flex justify-between items-start gap-4">
                          <h3 className="text-base font-extrabold text-white tracking-tight leading-snug break-words line-clamp-3">
                            {ex.title}
                          </h3>
                          {renderStatusBadge(ex.status)}
                        </div>

                        <div className="grid grid-cols-2 gap-4 text-xs">
                          <div>
                            <span className="text-[10px] text-zinc-500 uppercase font-semibold tracking-wider block">Course</span>
                            <span className="text-zinc-300 font-medium">{ex.course_title}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-zinc-500 uppercase font-semibold tracking-wider block">Lesson</span>
                            <span className="text-zinc-300 font-medium">
                              {ex.exam_type === "final" ? "Final Exam" : `Lesson ${ex.lesson_id}`}
                            </span>
                          </div>
                        </div>

                        {ex.status === "ended" && ex.ended_at && (
                          <div className="text-[10px] text-zinc-500 font-mono border-t border-white/5 pt-2 flex flex-col gap-0.5">
                            <span>Ended: {new Date(ex.ended_at).toLocaleString()}</span>
                            <span>By ID: {ex.ended_by}</span>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-white/5 mt-auto">
                          {ex.status === "active" && (
                            <button
                              onClick={() => handleExamAction(ex.id, ex.exam_type, "end")}
                              disabled={!!isActionLoading}
                              className="px-4 py-2 bg-rose-500/10 border border-rose-500/20 text-rose-400 hover:text-white hover:bg-rose-600 rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5 border-0"
                            >
                              {isActionLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                              End Test
                            </button>
                          )}

                          {ex.status === "ended" && (
                            <>
                              <button
                                onClick={() => selectExamForReview(ex)}
                                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                                  isActive
                                    ? "bg-violet-600 text-white shadow shadow-violet-600/25"
                                    : "bg-zinc-800 border border-white/5 text-zinc-300 hover:text-white hover:border-violet-500/30 hover:bg-violet-500/10"
                                }`}
                              >
                                <Eye className="w-3.5 h-3.5" />
                                Review Test
                              </button>

                              <button
                                onClick={() => handleExamAction(ex.id, ex.exam_type, "reopen")}
                                disabled={!!isActionLoading}
                                className="px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:text-white hover:bg-emerald-600 rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5 border-0"
                              >
                                {isActionLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                                Reopen Test
                              </button>

                              <button
                                onClick={() => handleExamAction(ex.id, ex.exam_type, "archive")}
                                disabled={!!isActionLoading}
                                className="px-4 py-2 bg-zinc-800 border border-white/5 text-zinc-400 hover:text-white hover:bg-zinc-700 rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-50 ml-auto flex items-center gap-1.5 border-0"
                              >
                                {isActionLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                                Archive
                              </button>
                            </>
                          )}

                          {ex.status === "archived" && (
                            <button
                              onClick={() => selectExamForReview(ex)}
                              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                                isActive
                                  ? "bg-violet-600 text-white shadow shadow-violet-600/25"
                                  : "bg-zinc-800 border border-white/5 text-zinc-300 hover:text-white hover:border-violet-500/30 hover:bg-violet-500/10"
                              }`}
                            >
                              <Eye className="w-3.5 h-3.5" />
                              View Review
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Submissions Review and Archived Reviews Section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* Left Column (2/3 width) - Review Workspace */}
              <div className="lg:col-span-2 glass-card rounded-2xl p-6 border border-white/10 flex flex-col gap-6">
                <div>
                  <h3 className="text-md font-bold text-white uppercase tracking-wider flex items-center gap-2">
                    <BookOpenCheck className="w-5 h-5 text-violet-400" />
                    {activeReviewExam 
                      ? `Review Queue: ${activeReviewExam.title}` 
                      : "Review Dashboard"}
                  </h3>
                  {activeReviewExam && (
                    <p className="text-xs text-zinc-500 mt-1">
                      Showing student submissions for course: <span className="font-bold text-zinc-300">{activeReviewExam.course_title}</span>
                    </p>
                  )}
                </div>

                {!activeReviewExam ? (
                  <div className="text-center py-16 border border-dashed border-white/5 rounded-2xl bg-zinc-900/10">
                    <p className="text-sm text-zinc-500">Select an exam from the Management section or Archived list to start grading.</p>
                  </div>
                ) : reviewSubmissions.length === 0 ? (
                  <div className="text-center py-16 border border-dashed border-white/5 rounded-2xl bg-zinc-900/10">
                    <p className="text-sm text-zinc-500">No candidate submissions recorded for this exam yet.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-white/5 text-[10px] text-zinc-500 uppercase tracking-wider">
                          <th className="pb-3 font-semibold">Student</th>
                          <th className="pb-3 font-semibold text-center">AI Score</th>
                          <th className="pb-3 font-semibold text-center">Warnings</th>
                          <th className="pb-3 font-semibold text-center">Mentor Score</th>
                          <th className="pb-3 font-semibold text-center">Review Status</th>
                          <th className="pb-3 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {reviewSubmissions.map((sub) => (
                          <tr key={sub.id} className="group hover:bg-zinc-900/30 transition-colors">
                            <td className="py-4 font-bold text-white group-hover:text-violet-400 transition-colors">{sub.username}</td>
                            <td className="py-4 text-center text-zinc-400 font-semibold">{sub.ai_score}%</td>
                            <td className="py-4 text-center font-semibold">
                              <div className="flex flex-col items-center gap-1">
                                <span className={`px-2 py-0.5 rounded text-[10px] ${
                                  sub.warnings >= 3 
                                    ? "bg-red-500/20 text-red-400 border border-red-500/30" 
                                    : sub.warnings > 0 
                                      ? "bg-amber-500/20 text-amber-400 border border-amber-500/30" 
                                      : "bg-emerald-500/10 text-emerald-400"
                                }`}>
                                  {sub.warnings} warnings
                                </span>
                                {violations.some(v => v.user_id === sub.user_id && v.course_id === sub.course_id) && (
                                  <span className="px-1.5 py-0.5 rounded bg-red-600 text-white text-[9px] font-extrabold animate-pulse uppercase tracking-wider flex items-center gap-1">
                                    <ShieldAlert className="w-3 h-3" /> Gaze Telemetry
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-4 text-center font-bold text-violet-400">
                              {sub.mentor_score !== null ? `${sub.mentor_score}%` : "—"}
                            </td>
                            <td className="py-4 text-center">
                              <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider ${
                                sub.review_status === "reviewed"
                                  ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                                  : "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                              }`}>
                                {sub.review_status}
                              </span>
                            </td>
                            <td className="py-4 text-right">
                              <button
                                onClick={() => {
                                  setSelectedExamSubmission(sub);
                                  setGradingScore(sub.mentor_score !== null ? String(sub.mentor_score) : String(sub.ai_score));
                                  setGradingFeedback(sub.feedback || "");
                                }}
                                className="px-2.5 py-1.5 bg-zinc-800 border border-white/5 hover:border-violet-500/30 hover:bg-violet-500/10 rounded-lg text-xs font-bold text-zinc-300 hover:text-white transition-all cursor-pointer ml-auto flex items-center gap-1"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                <span>{sub.review_status === "reviewed" ? "Inspect" : "Grade & Review"}</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Right Column (1/3 width) - Archived Reviews */}
              <div className="glass-card rounded-2xl p-6 border border-white/10 flex flex-col gap-4">
                <div className="flex items-center gap-2 text-violet-400">
                  <Archive className="w-5 h-5" />
                  <h3 className="text-xs font-bold uppercase tracking-wider">Archived Reviews</h3>
                </div>
                <p className="text-[11px] text-zinc-500 leading-normal">
                  Older ended or archived exams configured in your courses. Click on any to load its submission history.
                </p>

                <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
                  <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">Latest Ended Exam Queue</div>
                  {latestEndedExam ? (
                    <button
                      onClick={() => selectExamForReview(latestEndedExam)}
                      className={`w-full p-3 rounded-xl border text-left flex flex-col gap-1.5 transition-all cursor-pointer ${
                        activeReviewExam?.id === latestEndedExam.id && activeReviewExam?.exam_type === latestEndedExam.exam_type
                          ? "bg-violet-600/15 border-violet-500/30 text-white"
                          : "bg-zinc-950 border-transparent hover:border-white/5 text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-bold block truncate">{latestEndedExam.title}</span>
                        <span className="shrink-0 px-1 py-0.5 bg-rose-500/20 text-rose-400 rounded text-[8px] font-bold uppercase tracking-wide">Latest</span>
                      </div>
                      <div className="flex justify-between items-center text-[9px] text-zinc-500">
                        <span>{latestEndedExam.course_title}</span>
                        <span>{latestEndedExam.exam_type === "final" ? "Final" : "Lesson"}</span>
                      </div>
                    </button>
                  ) : (
                    <div className="text-[10px] text-zinc-600 py-2 border border-dashed border-white/5 rounded-xl text-center bg-zinc-950/20">No ended exams active.</div>
                  )}

                  <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-4 mb-1">Archived Exams</div>
                  {archivedExams.length === 0 ? (
                    <div className="text-[10px] text-zinc-600 py-4 border border-dashed border-white/5 rounded-xl text-center bg-zinc-950/20">No archived reviews found.</div>
                  ) : (
                    archivedExams.map((arch) => (
                      <button
                        key={`${arch.exam_type}-${arch.id}`}
                        onClick={() => selectExamForReview(arch)}
                        className={`w-full p-3 rounded-xl border text-left flex flex-col gap-1.5 transition-all cursor-pointer ${
                          activeReviewExam?.id === arch.id && activeReviewExam?.exam_type === arch.exam_type
                            ? "bg-violet-600/15 border-violet-500/30 text-white"
                            : "bg-zinc-950 border-transparent hover:border-white/5 text-zinc-400 hover:text-zinc-200"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-bold block truncate">{arch.title}</span>
                          {renderStatusBadge(arch.status)}
                        </div>
                        <div className="flex justify-between items-center text-[9px] text-zinc-500">
                          <span>{arch.course_title}</span>
                          <span>{arch.exam_type === "final" ? "Final" : "Lesson"}</span>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>
          </>
        )}

        {activeTab === "mentor_management" && adminUser?.role === "admin" && (
          <div className="space-y-8">
            {/* Header / Dashboard Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
              <div className="glass-card rounded-2xl p-6 border border-white/5 flex items-center gap-4 bg-zinc-900/40 animate-fade-in">
                <div className="p-3.5 rounded-xl bg-violet-500/10 text-violet-400 border border-violet-500/20">
                  <Layers className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-[10px] text-zinc-500 uppercase tracking-wider">Total Courses</p>
                  <p className="text-2xl font-black text-white">{allCourses.length}</p>
                </div>
              </div>
              <div className="glass-card rounded-2xl p-6 border border-white/5 flex items-center gap-4 bg-zinc-900/40 animate-fade-in">
                <div className="p-3.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <Users className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold">Total Mentors</p>
                  <p className="text-2xl font-black text-white">{allMentors.length}</p>
                </div>
              </div>
              <div className="glass-card rounded-2xl p-6 border border-white/5 flex items-center gap-4 bg-zinc-900/40 animate-fade-in">
                <div className="p-3.5 rounded-xl bg-fuchsia-500/10 text-fuchsia-400 border border-fuchsia-500/20">
                  <Activity className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold">Total Assignments</p>
                  <p className="text-2xl font-black text-white">
                    {Object.values(courseAssignments).reduce((acc, curr) => acc + curr.length, 0)}
                  </p>
                </div>
              </div>
              <div className="glass-card rounded-2xl p-6 border border-white/5 flex items-center gap-4 bg-zinc-900/40 animate-fade-in">
                <div className="p-3.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  <Clock className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold">Recent Assignment Events</p>
                  <p className="text-2xl font-black text-white">{logTotal}</p>
                </div>
              </div>
            </div>

            {/* Current Course Assignments Card Section */}
            <div className="glass-card rounded-2xl p-6 border border-white/10 flex flex-col gap-6 bg-zinc-900/40">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h2 className="text-md font-bold text-white uppercase tracking-wider flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-violet-400" /> Current Course Assignments
                  </h2>
                  <p className="text-xs text-zinc-500 mt-1">Assign multiple mentors to courses and view current access lists.</p>
                </div>
                
                {/* Search / Filter for Course Assignments */}
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3 w-4 h-4 text-zinc-500 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search courses..."
                    value={courseSearchQuery}
                    onChange={(e) => setCourseSearchQuery(e.target.value)}
                    className="w-full bg-zinc-950/80 border border-white/5 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-violet-500 transition-colors"
                  />
                </div>
              </div>

              {loadingAssignments ? (
                <div className="flex flex-col items-center justify-center py-12 gap-2">
                  <Loader2 className="w-6 h-6 text-violet-500 animate-spin" />
                  <p className="text-xs text-zinc-500">Retrieving assignments...</p>
                </div>
              ) : allCourses.filter(c => c.title.toLowerCase().includes(courseSearchQuery.toLowerCase())).length === 0 ? (
                <div className="text-center py-12 border border-dashed border-white/5 rounded-2xl bg-zinc-900/10">
                  <p className="text-sm text-zinc-500">No courses matching search.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {allCourses
                    .filter(c => c.title.toLowerCase().includes(courseSearchQuery.toLowerCase()))
                    .map((course) => {
                      const mentors = courseAssignments[course.id] || [];
                      // Find the most recent assignment metadata
                      const lastAssignment = mentors.reduce((latest, current) => {
                        if (!latest) return current;
                        if (!current.assigned_at) return latest;
                        return new Date(current.assigned_at) > new Date(latest.assigned_at) ? current : latest;
                      }, null as any);

                      const assignedBy = lastAssignment?.assigned_by ? `@${lastAssignment.assigned_by}` : "System Sync";
                      const lastUpdated = lastAssignment?.assigned_at ? new Date(lastAssignment.assigned_at).toLocaleDateString() : "—";

                      return (
                        <div key={course.id} className="glass-card rounded-2xl p-6 border border-white/5 flex flex-col gap-5 bg-zinc-900/40 hover:bg-zinc-900/60 transition-all hover:border-violet-500/20">
                          <div>
                            <h3 className="text-base font-bold text-white tracking-tight leading-snug break-words">
                              {course.title}
                            </h3>
                            <p className="text-xs text-zinc-500 mt-1">Course ID: {course.id}</p>
                          </div>

                          <div className="flex-1 space-y-3">
                            <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Assigned Mentors</div>
                            {mentors.length === 0 ? (
                              <p className="text-xs text-zinc-600 italic">No mentors assigned</p>
                            ) : (
                              <ul className="space-y-2">
                                {mentors.map((m) => (
                                  <li key={m.id} className="flex items-center justify-between gap-3 text-xs bg-zinc-950/40 p-2 rounded-lg border border-white/5">
                                    <span className="font-medium text-zinc-300">@{m.name}</span>
                                    <button
                                      onClick={() => handleRemoveMentorClick(course.id, m.id, m.name, course.title)}
                                      className="px-2 py-1 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer border-0"
                                    >
                                      Remove
                                    </button>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>

                          <div className="grid grid-cols-2 gap-4 text-[11px] text-zinc-500 border-t border-white/5 pt-4">
                            <div>
                              <span className="text-[9px] uppercase tracking-wider text-zinc-600 block">Assigned By</span>
                              <span className="font-bold text-zinc-400">{assignedBy}</span>
                            </div>
                            <div>
                              <span className="text-[9px] uppercase tracking-wider text-zinc-600 block">Last Updated</span>
                              <span className="font-bold text-zinc-400">{lastUpdated}</span>
                            </div>
                          </div>

                          <button
                            onClick={() => {
                              setSelectedAssignCourseId(String(course.id));
                              setSelectedAssignMentorId("");
                              setShowAssignModal(true);
                            }}
                            className="w-full py-2.5 bg-zinc-800 hover:bg-zinc-700 border border-white/5 text-zinc-300 hover:text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
                          >
                            Assign Mentor
                          </button>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "assignment_history" && adminUser?.role === "admin" && (
          <div className="glass-card rounded-2xl p-6 border border-white/10 flex flex-col gap-6 bg-zinc-900/40">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h2 className="text-md font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <Activity className="w-5 h-5 text-amber-400" /> Assignment History Logs
                </h2>
                <p className="text-xs text-zinc-500 mt-1">Audit trail of all administrative mentor assignments and removals.</p>
              </div>

              {/* Search / Filter for Audit Logs */}
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 w-4 h-4 text-zinc-500 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter logs..."
                  value={logSearchQuery}
                  onChange={(e) => setLogSearchQuery(e.target.value)}
                  className="w-full bg-zinc-950/80 border border-white/5 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-amber-500 transition-colors"
                />
              </div>
            </div>

            {loadingLogs ? (
              <div className="flex flex-col items-center justify-center py-12 gap-2">
                <Loader2 className="w-6 h-6 text-amber-500 animate-spin" />
                <p className="text-xs text-zinc-500">Querying audit trail...</p>
              </div>
            ) : assignmentLogs.filter(log => 
                log.course.toLowerCase().includes(logSearchQuery.toLowerCase()) ||
                log.mentor.toLowerCase().includes(logSearchQuery.toLowerCase()) ||
                log.admin.toLowerCase().includes(logSearchQuery.toLowerCase())
              ).length === 0 ? (
              <div className="text-center py-12 border border-dashed border-white/5 rounded-2xl bg-zinc-900/10">
                <p className="text-sm text-zinc-500">No events logged matching filter.</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-white/5 text-[10px] text-zinc-500 uppercase tracking-wider">
                        <th className="pb-3 font-semibold">Course</th>
                        <th className="pb-3 font-semibold">Mentor</th>
                        <th className="pb-3 font-semibold">Action</th>
                        <th className="pb-3 font-semibold">Timestamp</th>
                        <th className="pb-3 font-semibold">Admin</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 text-zinc-300">
                      {assignmentLogs
                        .filter(log => 
                          log.course.toLowerCase().includes(logSearchQuery.toLowerCase()) ||
                          log.mentor.toLowerCase().includes(logSearchQuery.toLowerCase()) ||
                          log.admin.toLowerCase().includes(logSearchQuery.toLowerCase())
                        )
                        .map((log) => (
                          <tr key={log.id} className="hover:bg-zinc-900/10 transition-colors">
                            <td className="py-3 font-semibold text-white">{log.course}</td>
                            <td className="py-3">@{log.mentor}</td>
                            <td className="py-3">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                  log.action === "assigned"
                                    ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                                    : "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                                }`}
                              >
                                {log.action}
                              </span>
                            </td>
                            <td className="py-3 text-[11px] text-zinc-500">
                              {new Date(log.timestamp).toLocaleString()}
                            </td>
                            <td className="py-3 font-bold text-zinc-400">@{log.admin}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Controls */}
                {logPages > 0 && (
                  <div className="flex items-center justify-between border-t border-white/5 pt-4">
                    <p className="text-zinc-500 text-[11px]">
                      Page {logPage} of {logPages} ({logTotal} total events)
                    </p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => fetchAssignmentLogs(adminUser.id, logPage - 1)}
                        disabled={logPage <= 1}
                        className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed border border-white/5 text-zinc-300 hover:text-white rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer"
                      >
                        Previous
                      </button>
                      <button
                        onClick={() => fetchAssignmentLogs(adminUser.id, logPage + 1)}
                        disabled={logPage >= logPages}
                        className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed border border-white/5 text-zinc-300 hover:text-white rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === "course_deletion" && adminUser?.role === "admin" && (
          <div className="space-y-8 animate-fade-in text-left">
            {/* Header Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
              <div className="glass-card rounded-2xl p-6 border border-white/5 flex items-center gap-4 bg-zinc-900/40">
                <div className="p-3.5 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20">
                  <Trash2 className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold">Deleted Courses</p>
                  <p className="text-2xl font-black text-white">
                    {allCourses.filter(c => c.status === "deleted").length}
                  </p>
                </div>
              </div>
              <div className="glass-card rounded-2xl p-6 border border-white/5 flex items-center gap-4 bg-zinc-900/40">
                <div className="p-3.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <Layers className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold">Active Courses</p>
                  <p className="text-2xl font-black text-white">
                    {allCourses.filter(c => c.status === "active" || !c.status).length}
                  </p>
                </div>
              </div>
              <div className="glass-card rounded-2xl p-6 border border-white/5 flex items-center gap-4 bg-zinc-900/40">
                <div className="p-3.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  <ShieldAlert className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold">Pending Purges</p>
                  <p className="text-2xl font-black text-white">
                    {allCourses.filter(c => c.status === "deleted" && !isEligibleForPurge(c.deleted_at)).length}
                  </p>
                </div>
              </div>
              <div className="glass-card rounded-2xl p-6 border border-white/5 flex items-center gap-4 bg-zinc-900/40">
                <div className="p-3.5 rounded-xl bg-violet-500/10 text-violet-400 border border-violet-500/20">
                  <Activity className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold">Total Audit Logs</p>
                  <p className="text-2xl font-black text-white">{deletionLogTotal}</p>
                </div>
              </div>
            </div>

            {/* Courses Deletion Management Card */}
            <div className="glass-card rounded-2xl p-6 border border-white/10 flex flex-col gap-6 bg-zinc-900/40">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h2 className="text-md font-bold text-white uppercase tracking-wider flex items-center gap-2">
                    <Trash2 className="w-5 h-5 text-rose-400" /> Course Deletion & Recovery System
                  </h2>
                  <p className="text-xs text-zinc-500 mt-1">Soft-delete courses, recover active courses, or permanently purge courses after the 30-day retention countdown.</p>
                </div>
                
                {/* Search Bar */}
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3 w-4 h-4 text-zinc-500 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search courses..."
                    value={courseSearchQuery}
                    onChange={(e) => setCourseSearchQuery(e.target.value)}
                    className="w-full bg-zinc-950/80 border border-white/5 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-rose-500 transition-colors"
                  />
                </div>
              </div>

              {allCourses.filter(c => c.title.toLowerCase().includes(courseSearchQuery.toLowerCase())).length === 0 ? (
                <div className="text-center py-12 border border-dashed border-white/5 rounded-2xl bg-zinc-900/10">
                  <p className="text-sm text-zinc-500">No courses matching search.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {allCourses
                    .filter(c => c.title.toLowerCase().includes(courseSearchQuery.toLowerCase()))
                    .map((course) => {
                      const isActive = course.status === "active" || !course.status;
                      const isDeleted = course.status === "deleted";
                      const purgeCountdownText = isDeleted ? getPurgeCountdownText(course.deleted_at) : "";
                      const eligibleForPurge = isDeleted ? isEligibleForPurge(course.deleted_at) : false;

                      return (
                        <div key={course.id} className="glass-card rounded-2xl p-6 border border-white/5 flex flex-col justify-between gap-5 bg-zinc-900/40 hover:bg-zinc-900/60 transition-all hover:border-rose-500/20">
                          <div>
                            <div className="flex justify-between items-start gap-4">
                              <h3 className="text-base font-bold text-white tracking-tight leading-snug break-words">
                                {course.title}
                              </h3>
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                  isActive
                                    ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                                    : "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                                }`}
                              >
                                {isActive ? "🟢 Active" : "🔴 Deleted"}
                              </span>
                            </div>
                            <p className="text-xs text-zinc-500 mt-2">Course ID: {course.id}</p>
                            <p className="text-xs text-zinc-400 mt-2 line-clamp-2">{course.description}</p>
                          </div>

                          <div className="space-y-4 border-t border-white/5 pt-4">
                            {isDeleted && (
                              <div className="flex items-center gap-2 text-xs">
                                <Clock className="w-4 h-4 text-rose-400" />
                                <span className={eligibleForPurge ? "text-emerald-400 font-bold" : "text-amber-400 font-semibold"}>
                                  {purgeCountdownText}
                                </span>
                              </div>
                            )}

                            <div className="flex gap-2">
                              {isActive ? (
                                <button
                                  onClick={() => openDeleteWorkflow(course)}
                                  className="w-full py-2 bg-rose-650/10 hover:bg-rose-600/20 border border-rose-500/30 text-rose-450 hover:text-rose-400 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer border-0"
                                >
                                  Delete Course
                                </button>
                              ) : (
                                <>
                                  <button
                                    onClick={() => handleActionClick(course, "restore")}
                                    className="w-1/2 py-2 bg-zinc-800 hover:bg-zinc-700 border border-white/5 text-zinc-300 hover:text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer border-0"
                                  >
                                    Restore Course
                                  </button>
                                  <button
                                    onClick={() => handleActionClick(course, "purge")}
                                    disabled={!eligibleForPurge}
                                    className={`w-1/2 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer border-0 ${
                                      eligibleForPurge
                                        ? "bg-rose-600 hover:bg-rose-700 text-white border border-rose-500/20"
                                        : "bg-zinc-950 text-zinc-600 border border-white/5 cursor-not-allowed opacity-50"
                                    }`}
                                  >
                                    Permanently Delete
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>

            {/* Deletion Audit History */}
            <div className="glass-card rounded-2xl p-6 border border-white/10 flex flex-col gap-6 bg-zinc-900/40">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h2 className="text-md font-bold text-white uppercase tracking-wider flex items-center gap-2">
                    <Activity className="w-5 h-5 text-rose-400" /> Course Deletion History
                  </h2>
                  <p className="text-xs text-zinc-500 mt-1">Audit log tracking all course deletion, restoration, and permanent purge actions.</p>
                </div>
              </div>

              {loadingDeletionLogs ? (
                <div className="flex flex-col items-center justify-center py-12 gap-2">
                  <Loader2 className="w-6 h-6 text-rose-500 animate-spin" />
                  <p className="text-xs text-zinc-500">Querying audit history...</p>
                </div>
              ) : deletionLogs.length === 0 ? (
                <div className="text-center py-12 border border-dashed border-white/5 rounded-2xl bg-zinc-900/10">
                  <p className="text-sm text-zinc-500">No course deletion events logged.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-white/5 text-[10px] text-zinc-500 uppercase tracking-wider">
                          <th className="pb-3 font-semibold">Course</th>
                          <th className="pb-3 font-semibold">Admin</th>
                          <th className="pb-3 font-semibold">Action</th>
                          <th className="pb-3 font-semibold">Timestamp</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5 text-zinc-300">
                        {deletionLogs.map((log) => (
                          <tr key={log.id} className="hover:bg-zinc-900/10 transition-colors">
                            <td className="py-3 font-semibold text-white">{log.course_title}</td>
                            <td className="py-3 font-bold text-zinc-400">@{log.admin_name}</td>
                            <td className="py-3">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                  log.action === "deleted"
                                    ? "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                                    : log.action === "restored"
                                    ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                                    : "bg-purple-500/10 text-purple-400 border border-purple-500/20"
                                }`}
                              >
                                {log.action}
                              </span>
                            </td>
                            <td className="py-3 text-[11px] text-zinc-500">
                              {new Date(log.timestamp).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination */}
                  {deletionLogPages > 0 && (
                    <div className="flex items-center justify-between border-t border-white/5 pt-4">
                      <p className="text-zinc-500 text-[11px]">
                        Page {deletionLogPage} of {deletionLogPages} ({deletionLogTotal} total logs)
                      </p>
                      <div className="flex gap-2">
                        <button
                          onClick={() => fetchDeletionLogs(deletionLogPage - 1)}
                          disabled={deletionLogPage <= 1}
                          className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed border border-white/5 text-zinc-300 hover:text-white rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer"
                        >
                          Previous
                        </button>
                        <button
                          onClick={() => fetchDeletionLogs(deletionLogPage + 1)}
                          disabled={deletionLogPage >= deletionLogPages}
                          className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed border border-white/5 text-zinc-300 hover:text-white rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

      </main>

      {/* Record Inspection Modal Overlay */}
      <AnimatePresence>
        {selectedRecord && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
            
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-4xl bg-zinc-900 border border-white/10 rounded-3xl p-6 md:p-8 shadow-2xl relative overflow-hidden flex flex-col max-h-[85vh]"
            >
              {/* Close trigger */}
              <button
                onClick={() => setSelectedRecord(null)}
                className="absolute top-4 right-4 p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-white/5 hover:text-white text-zinc-400 transition-all cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="mb-6">
                <span className="px-2.5 py-0.5 rounded bg-red-500/10 border border-red-500/20 text-red-400 text-[10px] font-bold tracking-widest uppercase">
                  Candidate Report Inspection
                </span>
                <h2 className="text-2xl font-bold text-white mt-1">{selectedRecord.username}</h2>
                <p className="text-xs text-zinc-500">Completed a {selectedRecord.mode} Simulation</p>
              </div>

              {/* Scrollable container for inspection columns */}
              <div className="flex-1 overflow-y-auto pr-2 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
                  
                  {/* Radar Chart */}
                  <div className="flex flex-col items-center justify-center bg-zinc-950/40 p-4 rounded-2xl border border-white/5">
                    <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-4">Competency Map</h3>
                    <svg viewBox="0 0 340 300" className="w-full max-w-[280px] h-auto overflow-visible">
                      <defs>
                        <radialGradient id="radarGlow" cx="50%" cy="50%" r="50%">
                          <stop offset="0%" stopColor="#ef4444" stopOpacity="0.25" />
                          <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
                        </radialGradient>
                      </defs>

                      {/* Concentric pentagon rings */}
                      {[0.2, 0.4, 0.6, 0.8, 1].map((scale, sIdx) => {
                        const levelCoords = getCoordinates(
                          { technical: 100, communication: 100, confidence: 100, problem_solving: 100, overall: 100 },
                          scale
                        );
                        const pathStr = levelCoords.map((c, i) => `${i === 0 ? "M" : "L"} ${c.x} ${c.y}`).join(" ") + " Z";
                        return (
                          <path
                            key={sIdx}
                            d={pathStr}
                            fill="none"
                            stroke="rgba(255, 255, 255, 0.05)"
                            strokeWidth="1"
                            strokeDasharray={sIdx !== 4 ? "4 4" : "none"}
                          />
                        );
                      })}

                      {/* Axes */}
                      {getCoordinates({ technical: 100, communication: 100, confidence: 100, problem_solving: 100, overall: 100 }).map((c, i) => (
                        <line
                          key={i}
                          x1={center}
                          y1={center}
                          x2={c.x}
                          y2={c.y}
                          stroke="rgba(255, 255, 255, 0.08)"
                          strokeWidth="1"
                        />
                      ))}

                      {/* Filled score polygon */}
                      <path
                        d={
                          getCoordinates(selectedRecord)
                            .map((c, i) => `${i === 0 ? "M" : "L"} ${c.x} ${c.y}`)
                            .join(" ") + " Z"
                        }
                        fill="url(#radarGlow)"
                        stroke="rgba(239, 68, 68, 0.7)"
                        strokeWidth="2"
                        className="transition-all duration-1000"
                      />

                      {/* Score vertices */}
                      {getCoordinates(selectedRecord).map((c, i) => (
                        <circle
                          key={i}
                          cx={c.x}
                          cy={c.y}
                          r="4"
                          className="fill-zinc-950 stroke-red-500 stroke-2"
                        />
                      ))}

                      {/* Outer dimension Labels */}
                      {getCoordinates({ technical: 100, communication: 100, confidence: 100, problem_solving: 100, overall: 100 }, 1.14).map((c, i) => {
                        const isLeft = c.x < center;
                        return (
                          <text
                            key={i}
                            x={c.x}
                            y={c.y + 4}
                            textAnchor={Math.abs(c.x - center) < 10 ? "middle" : isLeft ? "end" : "start"}
                            className="fill-zinc-400 font-semibold text-[8px] uppercase tracking-wide"
                          >
                            {dimensions[i].label}
                          </text>
                        );
                      })}
                    </svg>

                    {/* Numeric breakdown list */}
                    <div className="grid grid-cols-2 gap-x-6 gap-y-2 mt-4 w-full text-[10px] text-zinc-400 font-mono">
                      {dimensions.map((d) => (
                        <div key={d.key} className="flex justify-between border-b border-white/5 py-1">
                          <span className="uppercase">{d.label}:</span>
                          <span className="font-bold text-white">{(selectedRecord as any)[d.key]}/100</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Summary & transcript review */}
                  <div className="space-y-4">
                    <div className="bg-zinc-950/40 p-5 rounded-2xl border border-white/5 space-y-2">
                      <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-red-400" /> Executive Summary
                      </h4>
                      <p className="text-xs text-zinc-300 leading-relaxed font-light">
                        {selectedRecord.evaluation_data?.feedback?.overall_summary || 
                         "Demonstrated consistent competence, though optimization pathways are suggested below."}
                      </p>
                    </div>

                    <div className="bg-zinc-950/40 p-5 rounded-2xl border border-white/5 space-y-2">
                      <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Compensatory feedback</h4>
                      <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
                        {dimensions.slice(0, 4).map((dim) => {
                          const detail = selectedRecord.evaluation_data?.feedback?.[dim.key];
                          return detail ? (
                            <div key={dim.key} className="text-[11px]">
                              <span className="font-bold text-white uppercase">{dim.label}</span>:{" "}
                              <span className="text-zinc-400 leading-relaxed">{detail}</span>
                            </div>
                          ) : null;
                        })}
                      </div>
                    </div>
                  </div>

                </div>

                {/* Interview Transcript logs */}
                <div className="bg-zinc-950/40 p-5 rounded-2xl border border-white/5 space-y-3">
                  <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest border-b border-white/5 pb-2">
                    Simulation Transcript Log ({selectedRecord.transcript.length} turns)
                  </h3>
                  <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1 text-xs">
                    {selectedRecord.transcript.map((t, idx) => (
                      <div key={idx} className="space-y-1">
                        <p className={`font-bold uppercase tracking-wider text-[9px] ${
                          t.role === "assistant" || t.role === "interviewer" ? "text-red-400" : "text-amber-500"
                        }`}>
                          {t.role === "assistant" || t.role === "interviewer" ? "Interviewer" : "Candidate"}
                        </p>
                        <p className="text-zinc-300 leading-relaxed pl-2 border-l border-white/10 bg-zinc-900/10 py-1">{t.content}</p>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

            </motion.div>

          </div>
        )}
      </AnimatePresence>

      {/* Assign Mentor Modal Overlay */}
      <AnimatePresence>
        {showAssignModal && adminUser?.role === "admin" && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-zinc-900 border border-white/10 rounded-3xl p-6 md:p-8 shadow-2xl relative"
            >
              <button
                onClick={() => setShowAssignModal(false)}
                className="absolute top-4 right-4 p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-white/5 hover:text-white text-zinc-400 transition-all cursor-pointer border-0"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="mb-6">
                <span className="px-2.5 py-0.5 rounded bg-fuchsia-500/10 border border-fuchsia-500/20 text-fuchsia-400 text-[10px] font-bold tracking-widest uppercase">
                  Access Management
                </span>
                <h2 className="text-xl font-bold text-white mt-1">Assign Course Mentor</h2>
                <p className="text-xs text-zinc-500">
                  Course: <span className="font-bold text-zinc-300">
                    {allCourses.find(c => String(c.id) === selectedAssignCourseId)?.title || "—"}
                  </span>
                </p>
              </div>

              <form onSubmit={handleAssignMentor} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[10px] text-zinc-400 font-bold uppercase">Select Mentor</label>
                  <select
                    value={selectedAssignMentorId}
                    onChange={(e) => setSelectedAssignMentorId(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-white/5 text-sm text-white focus:outline-none focus:border-violet-500 transition-all"
                    required
                  >
                    <option value="">-- Choose Mentor --</option>
                    {availableMentors.map((m) => (
                      <option key={m.id} value={m.id}>@{m.name} ({m.email})</option>
                    ))}
                  </select>
                  {availableMentors.length === 0 && (
                    <p className="text-[10px] text-amber-500 font-medium">All mentors are already assigned to this course.</p>
                  )}
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAssignModal(false)}
                    className="px-4 py-2.5 bg-zinc-800 hover:bg-zinc-700 border border-white/5 text-zinc-300 hover:text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer border-0"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={assigning || !selectedAssignMentorId}
                    className="px-4 py-2.5 bg-fuchsia-600 hover:bg-fuchsia-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 border-0"
                  >
                    {assigning ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Assigning...</span>
                      </>
                    ) : (
                      <span>Assign</span>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Coding Exam Submission Review Modal Overlay */}
      <AnimatePresence>
        {selectedExamSubmission && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
            
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-4xl bg-zinc-900 border border-white/10 rounded-3xl p-6 md:p-8 shadow-2xl relative overflow-hidden flex flex-col max-h-[85vh]"
            >
              {/* Close trigger */}
              <button
                onClick={() => setSelectedExamSubmission(null)}
                className="absolute top-4 right-4 p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-white/5 hover:text-white text-zinc-400 transition-all cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="mb-6">
                <span className="px-2.5 py-0.5 rounded bg-violet-500/10 border border-violet-500/20 text-violet-400 text-[10px] font-bold tracking-widest uppercase">
                  Candidate Exam Evaluation & Override
                </span>
                <h2 className="text-2xl font-bold text-white mt-1">{selectedExamSubmission.username}</h2>
                <p className="text-xs text-zinc-500">Exam: {selectedExamSubmission.challenge_title} ({selectedExamSubmission.language})</p>
              </div>

              {/* Scrollable container for inspection columns */}
              <div className="flex-1 overflow-y-auto pr-2 space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                  
                  {/* Left Column: Code viewer */}
                  <div className="space-y-3">
                    <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-1.5">
                      <FileCode className="w-4 h-4 text-violet-400" /> Submitted Answer Code
                    </h3>
                    <pre className="font-mono text-xs text-zinc-300 bg-zinc-950 p-4 rounded-xl border border-white/5 max-h-[400px] overflow-auto leading-relaxed tab-size-4">
                      <code>{selectedExamSubmission.student_code}</code>
                    </pre>
                  </div>

                  {/* Right Column: AI Metrics & Grade Override form */}
                  <div className="space-y-6">
                    <div className="bg-zinc-950/40 p-5 rounded-2xl border border-white/5 space-y-3">
                      <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">AI Evaluator Feedback</h4>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="bg-zinc-900/50 p-3 rounded-xl border border-white/5">
                          <p className="text-[10px] text-zinc-500 uppercase">AI Grade</p>
                          <p className="text-xl font-black text-white">{selectedExamSubmission.ai_score}%</p>
                        </div>
                        <div className="bg-zinc-900/50 p-3 rounded-xl border border-white/5">
                          <p className="text-[10px] text-zinc-500 uppercase">Warnings count</p>
                          <p className={`text-xl font-black ${selectedExamSubmission.warnings >= 3 ? 'text-red-400' : 'text-zinc-300'}`}>{selectedExamSubmission.warnings}</p>
                        </div>
                      </div>
                      <div>
                        <p className="text-[10px] text-zinc-500 uppercase mb-1">AI Evaluator Notes</p>
                        <p className="text-xs text-zinc-300 leading-relaxed font-light bg-zinc-950/50 p-3 rounded-lg border border-white/5 max-h-[120px] overflow-y-auto font-mono">
                          {selectedExamSubmission.feedback || "No AI feedback recorded."}
                        </p>
                      </div>
                    </div>

                    {/* Associated Proctoring Alert */}
                    {(() => {
                      const violation = violations.find(
                        (v) => v.user_id === selectedExamSubmission.user_id && v.course_id === selectedExamSubmission.course_id
                      );
                      if (!violation) return null;
                      return (
                        <div className="bg-red-950/15 border border-red-500/20 p-5 rounded-2xl space-y-3">
                          <h4 className="text-xs font-bold text-red-400 uppercase tracking-widest flex items-center gap-1.5">
                            <ShieldAlert className="w-4 h-4 text-red-500 animate-pulse" />
                            Classified Proctoring Screenrecording
                          </h4>
                          
                          <p className="text-[11px] text-zinc-400 leading-relaxed font-light">
                            A gaze tracking proctoring alert was recorded during the test.
                          </p>

                          {/* Inline Video Player */}
                          <div className="relative aspect-video w-full rounded-xl overflow-hidden border border-white/10 bg-black flex items-center justify-center">
                            <video
                              src={`${API_BASE_URL}/${violation.image_path}`}
                              controls
                              autoPlay
                              loop
                              className="w-full rounded-lg border border-white/10"
                            />
                          </div>

                          <div className="bg-red-950/30 border border-red-500/10 p-3 rounded-lg text-[10px] text-red-400 leading-relaxed">
                            <strong>⚠️ One-Time Security Policy:</strong> This screenrecording is classified for student privacy. Submitting the grade will permanently erase this WebM file from server disk and database storage.
                          </div>
                        </div>
                      );
                    })()}

                    {/* Mentor grading form */}
                    <form onSubmit={handleGradeSubmission} className="bg-zinc-950/40 p-5 rounded-2xl border border-white/5 space-y-4">
                      <h4 className="text-xs font-bold text-violet-400 uppercase tracking-widest">Mentor Evaluation Override</h4>
                      
                      <div>
                        <label className="text-[10px] font-semibold text-zinc-400 block mb-1">MENTOR OVERRIDE SCORE (0 - 100)</label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={gradingScore}
                          onChange={(e) => setGradingScore(e.target.value)}
                          placeholder="Enter final score (>= 80 passes)"
                          required
                          className="w-full bg-zinc-950 border border-white/5 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-700 focus:outline-none focus:border-violet-500"
                        />
                      </div>

                      <div>
                        <label className="text-[10px] font-semibold text-zinc-400 block mb-1">MENTOR EVALUATION FEEDBACK</label>
                        <textarea
                          rows={4}
                          value={gradingFeedback}
                          onChange={(e) => setGradingFeedback(e.target.value)}
                          placeholder="Provide feedback on logic complexity, formatting, and performance overrides..."
                          required
                          className="w-full bg-zinc-950 border border-white/5 rounded-xl p-3 text-xs text-zinc-300 placeholder-zinc-700 focus:outline-none focus:border-violet-500 resize-none leading-relaxed"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={submittingGrade}
                        className="w-full py-2.5 bg-violet-600 hover:bg-violet-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white text-[10px] font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        {submittingGrade ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Updating Submission...</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle className="w-3.5 h-3.5" />
                            <span>Submit Mentor Grade</span>
                          </>
                        )}
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>



      {/* Toast Notification Container */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.95 }}
              className={`p-4 rounded-xl border shadow-2xl flex items-center justify-between gap-3 pointer-events-auto backdrop-blur-md ${
                toast.type === "success"
                  ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
                  : toast.type === "error"
                  ? "bg-rose-500/10 border-rose-500/20 text-rose-400"
                  : "bg-zinc-900/90 border-white/10 text-zinc-300"
              }`}
            >
              <span className="text-xs font-semibold">{toast.message}</span>
              <button
                onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
                className="text-zinc-500 hover:text-zinc-300 p-0.5 rounded cursor-pointer border-0 bg-transparent"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Confirmation Modal Overlay */}
      <AnimatePresence>
        {confirmModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm bg-zinc-900 border border-white/10 rounded-2xl p-6 shadow-2xl relative animate-fade-in"
            >
              <h3 className="text-lg font-bold text-white mb-2">{confirmModal.title}</h3>
              <p className="text-xs text-zinc-400 mb-6 leading-relaxed">{confirmModal.message}</p>
              
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setConfirmModal(null)}
                  className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 border border-white/5 text-zinc-300 hover:text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer border-0"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    confirmModal.onConfirm();
                    setConfirmModal(null);
                  }}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer border-0"
                >
                  Confirm
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Course Deletion Multi-step Modal */}
      <AnimatePresence>
        {showDeleteWorkflow && selectedDeleteCourse && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-zinc-900 border border-white/10 rounded-2xl p-6 shadow-2xl relative text-left"
            >
              {/* Close Button */}
              <button
                onClick={() => setShowDeleteWorkflow(false)}
                className="absolute top-4 right-4 p-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-white/5 hover:text-white text-zinc-400 transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="mb-4">
                <span className="px-2 py-0.5 rounded bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[9px] font-bold tracking-widest uppercase">
                  Delete Course — Step {deleteStep} of 3
                </span>
                <h3 className="text-lg font-bold text-white mt-1">Delete Course</h3>
              </div>

              {deleteStep === 1 && (
                <div className="space-y-4">
                  <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-4 flex gap-3 text-rose-450">
                    <ShieldAlert className="w-5 h-5 shrink-0" />
                    <div className="text-xs leading-relaxed font-medium">
                      <p className="font-bold mb-1">Delete Course</p>
                      <p>This action will hide the course from all students and mentors.</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
                      Affected Records:
                    </span>
                    {loadingSummary ? (
                      <div className="flex items-center gap-2 text-zinc-500 py-2">
                        <Loader2 className="w-4 h-4 animate-spin text-rose-500" />
                        <span className="text-xs">Calculating deletion impact...</span>
                      </div>
                    ) : deleteErrorMessage ? (
                      <div className="text-xs text-rose-400 font-semibold p-2 bg-rose-500/5 rounded-lg border border-rose-500/10">
                        {deleteErrorMessage}
                      </div>
                    ) : deletionSummary ? (
                      <ul className="text-xs text-zinc-300 space-y-2 bg-zinc-950/40 p-4 rounded-xl border border-white/5 font-mono">
                        <li className="flex justify-between">
                          <span>Lessons:</span>
                          <span className="font-bold text-white">{deletionSummary.lessons}</span>
                        </li>
                        <li className="flex justify-between">
                          <span>Exams:</span>
                          <span className="font-bold text-white">
                            {deletionSummary.lesson_exams + deletionSummary.final_exams}
                          </span>
                        </li>
                        <li className="flex justify-between">
                          <span>Enrollments:</span>
                          <span className="font-bold text-white">{deletionSummary.enrollments}</span>
                        </li>
                        <li className="flex justify-between">
                          <span>Mentor Assignments:</span>
                          <span className="font-bold text-white">{deletionSummary.mentor_assignments}</span>
                        </li>
                        <li className="flex justify-between">
                          <span>Submissions & Attempts:</span>
                          <span className="font-bold text-white">
                            {deletionSummary.quiz_submissions + deletionSummary.exam_attempts}
                          </span>
                        </li>
                      </ul>
                    ) : null}
                  </div>

                  <p className="text-xs text-zinc-400 font-medium">Continue?</p>

                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      onClick={() => setShowDeleteWorkflow(false)}
                      className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 border border-white/5 text-zinc-300 hover:text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer border-0"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => setDeleteStep(2)}
                      disabled={loadingSummary || !!deleteErrorMessage}
                      className="px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer border-0"
                    >
                      Continue
                    </button>
                  </div>
                </div>
              )}

              {deleteStep === 2 && (
                <div className="space-y-4">
                  <p className="text-xs text-zinc-400 leading-relaxed font-medium">
                    To confirm course deletion, please type <span className="text-white font-mono font-bold uppercase">DELETE</span> exactly (case-sensitive) in the input below.
                  </p>
                  
                  <div>
                    <input
                      type="text"
                      placeholder="Type DELETE"
                      value={confirmDeleteText}
                      onChange={(e) => {
                        setConfirmDeleteText(e.target.value);
                        setDeleteErrorMessage("");
                      }}
                      className="w-full bg-zinc-950/80 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white placeholder-zinc-700 focus:outline-none focus:border-rose-500 transition-colors"
                    />
                    {deleteErrorMessage && (
                      <p className="text-[11px] text-rose-400 font-semibold mt-1.5 flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        {deleteErrorMessage}
                      </p>
                    )}
                  </div>

                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      onClick={() => setDeleteStep(1)}
                      className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 border border-white/5 text-zinc-300 hover:text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer border-0"
                    >
                      Back
                    </button>
                    <button
                      onClick={() => {
                        if (confirmDeleteText !== "DELETE") {
                          setDeleteErrorMessage("Confirmation text does not match.");
                        } else {
                          setDeleteErrorMessage("");
                          setDeleteStep(3);
                        }
                      }}
                      className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer border-0"
                    >
                      Confirm Deletion
                    </button>
                  </div>
                </div>
              )}

              {deleteStep === 3 && (
                <form onSubmit={executeDeleteCourse} className="space-y-4">
                  <p className="text-xs text-zinc-400 leading-relaxed font-medium">
                    Enter your administrator password to finalize the deletion.
                  </p>

                  <div className="relative">
                    <Lock className="absolute left-3 w-4 h-4 text-zinc-500 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      placeholder="Confirm Administrator Password"
                      value={confirmDeletePassword}
                      onChange={(e) => {
                        setConfirmDeletePassword(e.target.value);
                        setDeleteErrorMessage("");
                      }}
                      required
                      className="w-full bg-zinc-950/80 border border-white/10 rounded-xl pl-9 pr-4 py-2.5 text-xs text-white placeholder-zinc-700 focus:outline-none focus:border-rose-500 transition-colors"
                    />
                    {deleteErrorMessage && (
                      <p className="text-[11px] text-rose-400 font-semibold mt-1.5 flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        {deleteErrorMessage}
                      </p>
                    )}
                  </div>

                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setDeleteStep(2)}
                      className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 border border-white/5 text-zinc-300 hover:text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer border-0"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      disabled={submittingDelete}
                      className="px-4 py-2 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer border-0 flex items-center gap-2"
                    >
                      {submittingDelete && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      Finalize Delete
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Restore/Purge Password Confirmation Modal */}
      <AnimatePresence>
        {showPasswordConfirmModal && selectedActionCourse && passwordConfirmAction && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm bg-zinc-900 border border-white/10 rounded-2xl p-6 shadow-2xl relative text-left"
            >
              {/* Close Button */}
              <button
                onClick={() => setShowPasswordConfirmModal(false)}
                className="absolute top-4 right-4 p-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-white/5 hover:text-white text-zinc-400 transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <h3 className="text-lg font-bold text-white mb-2">
                {passwordConfirmAction === "restore" ? "Restore Course" : "Permanently Purge Course"}
              </h3>
              
              <p className="text-xs text-zinc-405 mb-4 leading-relaxed font-medium">
                {passwordConfirmAction === "restore"
                  ? `Are you sure you want to restore "${selectedActionCourse.title}"? The course will become visible to students and mentors again.`
                  : `WARNING: This will permanently purge "${selectedActionCourse.title}". This action is irreversible and all lessons, exams, and submissions will be destroyed.`}
              </p>

              <form onSubmit={executeActionWithPassword} className="space-y-4">
                <div className="relative">
                  <Lock className="absolute left-3 w-4 h-4 text-zinc-500 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    placeholder="Confirm Administrator Password"
                    value={confirmActionPassword}
                    onChange={(e) => {
                      setConfirmActionPassword(e.target.value);
                      setActionErrorMessage("");
                    }}
                    required
                    className="w-full bg-zinc-950/80 border border-white/10 rounded-xl pl-9 pr-4 py-2.5 text-xs text-white placeholder-zinc-700 focus:outline-none focus:border-rose-500 transition-colors"
                  />
                  {actionErrorMessage && (
                    <p className="text-[11px] text-rose-400 font-semibold mt-1.5 flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      {actionErrorMessage}
                    </p>
                  )}
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowPasswordConfirmModal(false)}
                    className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 border border-white/5 text-zinc-300 hover:text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer border-0"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingAction}
                    className="px-4 py-2 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer border-0 flex items-center gap-2"
                  >
                    {submittingAction && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Confirm Action
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}

interface MetricCardProps {
  icon: React.ReactNode;
  title: string;
  value: string | number;
  sub: string;
}

function MetricCard({ icon, title, value, sub }: MetricCardProps) {
  return (
    <div className="glass-card p-6 rounded-2xl border border-white/10 flex flex-col gap-2 hover:border-red-500/20 hover:bg-zinc-900/40 transition-all group">
      <div className="flex justify-between items-start">
        <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest">{title}</span>
        <div className="w-10 h-10 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center group-hover:scale-105 transition-transform">
          {icon}
        </div>
      </div>
      <p className="text-3xl font-extrabold text-white mt-2 group-hover:text-red-400 transition-colors">{value}</p>
      <span className="text-[10px] text-zinc-500 font-medium">{sub}</span>
    </div>
  );
}

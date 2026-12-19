import { createContext, useContext, useEffect, useState, useMemo, useCallback } from "react";
import { toast } from "react-toastify";
import { CreatePatient, getPatients, EditPatients, DeletePatient } from "../services/patients";
import { AddDoctor, getDoctors } from "../services/doctor";
import { createAppointment, getAppointments, updateAppointment, deleteAppointment } from "../services/appointments";
import { getPrescriptions } from "../services/prescriptions";
import { getStaff } from "../services/staff";
import { axiosInstance } from "../services/axiosInstance";
import { ROLES, normalizeRole, canAccessRoute, hasPermission as rbacHasPermission, expandStaffPermissions } from "../utils/rbac";

export const ContextProvider = createContext();
export const useAuth = () => useContext(ContextProvider);

function StoreManagement({ children }) {
    const userString = localStorage.getItem("user");
    const userdata = userString ? JSON.parse(userString) : null;
    const token = userdata?.token || userdata?.data?.token || userdata?.accessToken || userdata?.data?.accessToken;

    const [user, setUser] = useState(userString);
    const [isAuthenticated, setIsAuthenticated] = useState(() => !!token);
    const [Patients, setPatients] = useState([]);
    const [Doctors, setDoctors] = useState([]);
    const [Appointments, setAppointments] = useState([]);
    const [Prescriptions, setPrescriptions] = useState([]);
    const [dashboardLoading, setDashboardLoading] = useState(true);
    const [loading, setLoading] = useState({ patients: true, doctors: true, appointments: true, prescriptions: true });
    const [isEditClick, setIsEditClick] = useState(false);
    const [selectedPatientData, setSelectedPatientData] = useState(null);

    // Dynamic permissions state for staff members (null = not initialized yet)
    const [staffPermissions, setStaffPermissions] = useState(() => {
        try {
            const raw = userString || localStorage.getItem("user");
            if (!raw) return null;
            const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
            const u = parsed?.data?.user || parsed?.user || parsed?.data?.staff || parsed?.staff || parsed?.data || parsed;
            return Array.isArray(u?.permissions) ? expandStaffPermissions(u.permissions) : null;
        } catch {
            return null;
        }
    });

    // Synchronize staffPermissions whenever user state updates
    useEffect(() => {
        if (user) {
            try {
                const parsed = typeof user === "string" ? JSON.parse(user) : user;
                const u = parsed?.data?.user || parsed?.user || parsed?.data?.staff || parsed?.staff || parsed?.data || parsed;
                if (Array.isArray(u?.permissions)) {
                    setStaffPermissions(expandStaffPermissions(u.permissions));
                } else {
                    setStaffPermissions(null);
                }
            } catch (e) {
                console.warn('Error syncing staff permissions from user state:', e);
            }
        } else {
            setStaffPermissions(null);
        }
    }, [user]);

    // Parse current logged-in user and role dynamically
    const currentUser = useMemo(() => {
        try {
            const raw = user || localStorage.getItem("user");
            if (!raw) return null;
            const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
            const baseUser = parsed?.data?.user || parsed?.user || parsed?.data?.patient || parsed?.patient || parsed?.data?.doctor || parsed?.doctor || parsed?.data?.staff || parsed?.staff || parsed?.data || parsed;
            if (!baseUser) return null;

            const perms = Array.isArray(staffPermissions)
                ? staffPermissions
                : (Array.isArray(baseUser.permissions) ? baseUser.permissions : []);

            // Comprehensive clinicId resolution across all auth shapes and JWT payload
            let resolvedClinicId = 
                baseUser.clinicId || 
                baseUser.clinic_id || 
                baseUser.clinic?._id || 
                baseUser.clinic?.id ||
                parsed?.data?.clinicId || 
                parsed?.data?.clinic_id || 
                parsed?.clinicId || 
                parsed?.clinic_id || 
                parsed?.data?.clinic?._id || 
                parsed?.clinic?._id || 
                parsed?.data?.clinic?.id || 
                parsed?.clinic?.id || 
                localStorage.getItem('clinicId') || 
                localStorage.getItem('clinic_id') || 
                null;

            // If still not found, decode JWT token payload
            if (!resolvedClinicId && token && typeof token === 'string' && token.split('.').length === 3) {
                try {
                    const payloadBase64 = token.split('.')[1];
                    const decoded = JSON.parse(atob(payloadBase64.replace(/-/g, '+').replace(/_/g, '/')));
                    resolvedClinicId = decoded?.clinicId || decoded?.clinic_id || decoded?.clinic?._id || decoded?.clinic?.id || null;
                } catch {}
            }

            if (resolvedClinicId) {
                try {
                    localStorage.setItem('clinicId', String(resolvedClinicId));
                } catch {}
            }

            const clinicName = baseUser.clinicName || parsed?.data?.clinic?.name || parsed?.clinic?.name || localStorage.getItem('clinicName') || '';
            if (clinicName) {
                try {
                    localStorage.setItem('clinicName', String(clinicName));
                } catch {}
            }

            return {
                ...baseUser,
                clinicId: resolvedClinicId ? String(resolvedClinicId) : null,
                clinicName,
                permissions: perms,
            };
        } catch {
            return null;
        }
    }, [user, staffPermissions]);

    const userRole = useMemo(() => {
        const rawRole = currentUser?.role || currentUser?.employment || currentUser?.designation || currentUser?.type || currentUser?.accountType || (currentUser?.patient ? 'patient' : null);
        return normalizeRole(rawRole);
    }, [currentUser]);

    // Proactively re-sync staff permissions from the backend staff registry on load / refresh
    useEffect(() => {
        if (!token || userRole !== 'staff') return;

        let isMounted = true;
        const syncFromServer = async () => {
            try {
                const staffRes = await getStaff(token);
                const staffList = Array.isArray(staffRes?.data) ? staffRes.data : Array.isArray(staffRes) ? staffRes : [];
                const userEmail = (currentUser?.email || '').toLowerCase().trim();
                const userId = String(currentUser?._id || currentUser?.id || '');
                const userName = (currentUser?.name || currentUser?.fullName || '').toLowerCase().trim();

                const matched = staffList.find(s => 
                    (s.email && s.email.toLowerCase().trim() === userEmail) ||
                    (s.employeeuserId && String(s.employeeuserId) === userId) ||
                    (s._id && String(s._id) === userId) ||
                    (s.fullName && s.fullName.toLowerCase().trim() === userName)
                );

                if (isMounted && matched && Array.isArray(matched.permissions)) {
                    const expanded = expandStaffPermissions(matched.permissions);
                    setStaffPermissions(expanded);
                    try {
                        const raw = localStorage.getItem("user");
                        if (raw) {
                            const parsed = JSON.parse(raw);
                            const applyUpdate = (target) => {
                                if (target && typeof target === 'object') {
                                    target.permissions = expanded;
                                    if (matched.employment) target.employment = matched.employment;
                                    if (matched.designation) target.designation = matched.designation;
                                }
                            };
                            if (parsed.data?.user) applyUpdate(parsed.data.user);
                            if (parsed.user) applyUpdate(parsed.user);
                            if (parsed.data?.staff) applyUpdate(parsed.data.staff);
                            if (parsed.staff) applyUpdate(parsed.staff);
                            if (parsed.data && !parsed.data.user) applyUpdate(parsed.data);
                            localStorage.setItem("user", JSON.stringify(parsed));
                        }
                    } catch {}
                }
            } catch (err) {
                console.warn('Could not sync staff permissions from server in store:', err);
            }
        };

        syncFromServer();
        return () => { isMounted = false; };
    }, [token, userRole, currentUser?.email, currentUser?._id, currentUser?.id]);

    const canAccess = useCallback((path) => canAccessRoute(path, userRole, currentUser), [userRole, currentUser]);
    const hasPermission = useCallback((permission) => rbacHasPermission(permission, currentUser), [currentUser]);

    // ─── Doctor Identity & Role Filtering Helpers ──────────────────────────────
    const isDoctor = userRole === ROLES.DOCTOR;

    const currentDoctor = useMemo(() => {
        if (!isDoctor || !currentUser) return null;
        const list = Array.isArray(Doctors?.data) ? Doctors.data : Array.isArray(Doctors) ? Doctors : [];
        const currentUserId = String(currentUser?._id || currentUser?.id || currentUser?.userId || '');
        const currentUserEmail = (currentUser?.email || '').toLowerCase().trim();
        const currentUserName = (currentUser?.name || currentUser?.full_name || '').toLowerCase().trim();

        const match = list.find((d) => {
            const docUserId = String(d.userId || d.user_id || d.user?._id || '');
            const docId = String(d._id || d.id || '');
            const docEmail = (d.email || '').toLowerCase().trim();
            const docName = (d.full_name || d.name || '').toLowerCase().trim();

            return (
                (currentUserId && (docUserId === currentUserId || docId === currentUserId)) ||
                (currentUserEmail && docEmail === currentUserEmail) ||
                (currentUserName && (docName === currentUserName || docName.includes(currentUserName) || currentUserName.includes(docName)))
            );
        });

        return match || {
            _id: currentUserId,
            userId: currentUserId,
            full_name: currentUser?.name || 'Doctor',
            email: currentUser?.email || ''
        };
    }, [isDoctor, currentUser, Doctors]);

    // Checks if an appointment is assigned to the logged-in doctor
    const isDoctorAppointment = useCallback((apt) => {
        if (!apt || !isDoctor || !currentUser) return true;
        const currentUserId = String(currentUser?._id || currentUser?.id || currentUser?.userId || '');
        const docId = String(currentDoctor?._id || currentDoctor?.id || '');
        const docUserId = String(currentDoctor?.userId || currentDoctor?.user_id || '');
        const docEmail = (currentDoctor?.email || currentUser?.email || '').toLowerCase().trim();
        const docName = (currentDoctor?.full_name || currentDoctor?.name || currentUser?.name || '').toLowerCase().trim();

        const aptDoc = apt.doctor;
        const aptDocId = String(typeof aptDoc === 'object' && aptDoc !== null ? aptDoc._id || aptDoc.id : aptDoc || apt.doctorId || '');
        const aptDocEmail = (typeof aptDoc === 'object' && aptDoc !== null ? aptDoc.email : '').toLowerCase().trim();
        const aptDocName = (typeof aptDoc === 'object' && aptDoc !== null ? aptDoc.full_name || aptDoc.name : apt.doctor_name || '').toLowerCase().trim();

        return Boolean(
            (docId && aptDocId === docId) ||
            (currentUserId && aptDocId === currentUserId) ||
            (docUserId && aptDocId === docUserId) ||
            (docEmail && aptDocEmail && docEmail === aptDocEmail) ||
            (docName && aptDocName && (docName === aptDocName || aptDocName.includes(docName) || docName.includes(aptDocName)))
        );
    }, [isDoctor, currentUser, currentDoctor]);

    // Checks if a prescription was issued by the logged-in doctor
    const isDoctorPrescription = useCallback((rx) => {
        if (!rx || !isDoctor || !currentUser) return true;
        const currentUserId = String(currentUser?._id || currentUser?.id || currentUser?.userId || '');
        const docId = String(currentDoctor?._id || currentDoctor?.id || '');
        const docUserId = String(currentDoctor?.userId || currentDoctor?.user_id || '');
        const docName = (currentDoctor?.full_name || currentDoctor?.name || currentUser?.name || '').toLowerCase().trim();

        const rxDocId = String(typeof rx.doctorId === 'object' && rx.doctorId !== null ? rx.doctorId._id || rx.doctorId.id : rx.doctorId || rx.doctor_id || '');
        const rxDocName = (typeof rx.doctorId === 'object' && rx.doctorId !== null ? rx.doctorId.full_name || rx.doctorId.name : rx.doctorName || rx.doctor_name || '').toLowerCase().trim();

        return Boolean(
            (docId && rxDocId === docId) ||
            (currentUserId && rxDocId === currentUserId) ||
            (docUserId && rxDocId === docUserId) ||
            (docName && rxDocName && (docName === rxDocName || rxDocName.includes(docName) || docName.includes(rxDocName)))
        );
    }, [isDoctor, currentUser, currentDoctor]);

    // Checks if a skin treatment chart belongs to the logged-in doctor
    const isDoctorSkinChart = useCallback((chart) => {
        if (!chart || !isDoctor || !currentUser) return true;
        const currentUserId = String(currentUser?._id || currentUser?.id || currentUser?.userId || '');
        const docId = String(currentDoctor?._id || currentDoctor?.id || '');
        const docUserId = String(currentDoctor?.userId || currentDoctor?.user_id || '');
        const docName = (currentDoctor?.full_name || currentDoctor?.name || currentUser?.name || '').toLowerCase().trim();

        const chartDocId = String(typeof chart.doctorId === 'object' && chart.doctorId !== null ? chart.doctorId._id || chart.doctorId.id : chart.doctorId || chart.doctor_id || '');
        const chartDocName = (typeof chart.doctorId === 'object' && chart.doctorId !== null ? chart.doctorId.full_name || chart.doctorId.name : chart.doctorName || chart.doctor_name || '').toLowerCase().trim();

        return Boolean(
            (docId && chartDocId === docId) ||
            (currentUserId && chartDocId === currentUserId) ||
            (docUserId && chartDocId === docUserId) ||
            (docName && chartDocName && (docName === chartDocName || chartDocName.includes(docName) || docName.includes(chartDocName)))
        );
    }, [isDoctor, currentUser, currentDoctor]);

    // Checks if an invoice is associated with the logged-in doctor
    const isDoctorInvoice = useCallback((inv) => {
        if (!inv || !isDoctor || !currentUser) return true;
        const currentUserId = String(currentUser?._id || currentUser?.id || currentUser?.userId || '');
        const docId = String(currentDoctor?._id || currentDoctor?.id || '');
        const docUserId = String(currentDoctor?.userId || currentDoctor?.user_id || '');
        const docName = (currentDoctor?.full_name || currentDoctor?.name || currentUser?.name || '').toLowerCase().trim();

        const invDocId = String(inv.doctorId || inv.doctor_id || (typeof inv.doctor === 'object' && inv.doctor !== null ? inv.doctor._id || inv.doctor.id : inv.doctor) || '');
        const invDocName = (inv.doctorName || inv.doctor_name || (typeof inv.doctor === 'object' && inv.doctor !== null ? inv.doctor.full_name || inv.doctor.name : '') || '').toLowerCase().trim();

        return Boolean(
            (docId && invDocId === docId) ||
            (currentUserId && invDocId === currentUserId) ||
            (docUserId && invDocId === docUserId) ||
            (docName && invDocName && (docName === invDocName || invDocName.includes(docName) || docName.includes(invDocName)))
        );
    }, [isDoctor, currentUser, currentDoctor]);

    // Checks if a patient is associated with the logged-in doctor (via assignment, appointments, or prescriptions)
    const isDoctorPatient = useCallback((patient) => {
        if (!patient || !isDoctor || !currentUser) return true;
        const currentUserId = String(currentUser?._id || currentUser?.id || currentUser?.userId || '');
        const docId = String(currentDoctor?._id || currentDoctor?.id || '');
        const docUserId = String(currentDoctor?.userId || currentDoctor?.user_id || '');
        const docName = (currentDoctor?.full_name || currentDoctor?.name || currentUser?.name || '').toLowerCase().trim();

        const patDocId = String(typeof patient.doctor === 'object' && patient.doctor !== null ? patient.doctor._id || patient.doctor.id : patient.doctor || patient.doctorId || patient.assignedDoctor || patient.primaryDoctor || '');
        const patDocName = (typeof patient.doctor === 'object' && patient.doctor !== null ? patient.doctor.full_name || patient.doctor.name : patient.doctor_name || patient.assignedDoctorName || '').toLowerCase().trim();

        // 1. Direct assignment match
        if (
            (docId && patDocId === docId) ||
            (currentUserId && patDocId === currentUserId) ||
            (docUserId && patDocId === docUserId) ||
            (docName && patDocName && (docName === patDocName || patDocName.includes(docName) || docName.includes(patDocName)))
        ) {
            return true;
        }

        // 2. Appointment match: has an appointment with this doctor
        const patId = String(patient._id || patient.id || '');
        const aptList = Array.isArray(Appointments?.data) ? Appointments.data : Array.isArray(Appointments) ? Appointments : [];
        const hasAptWithDoc = aptList.some((apt) => {
            const aptPatId = String(typeof apt.patient === 'object' && apt.patient !== null ? apt.patient._id || apt.patient.id : apt.patient || apt.patientId || '');
            return aptPatId === patId && isDoctorAppointment(apt);
        });
        if (hasAptWithDoc) return true;

        // 3. Prescription match: has a prescription written by this doctor
        const rxList = Array.isArray(Prescriptions?.data) ? Prescriptions.data : Array.isArray(Prescriptions) ? Prescriptions : [];
        const hasRxWithDoc = rxList.some((rx) => {
            const rxPatId = String(typeof rx.patientId === 'object' && rx.patientId !== null ? rx.patientId._id || rx.patientId.id : rx.patientId || '');
            return rxPatId === patId && isDoctorPrescription(rx);
        });
        if (hasRxWithDoc) return true;

        return false;
    }, [isDoctor, currentUser, currentDoctor, Appointments, Prescriptions, isDoctorAppointment, isDoctorPrescription]);

    const getAllPatience = useCallback(async (silent = false) => {
        if (!token) return [];
        if (!silent) setLoading((current) => ({ ...current, patients: true }));
        try {
            const res = await getPatients(token);
            console.log('response', res);
            const list = Array.isArray(res?.data?.data)
                ? res.data.data
                : Array.isArray(res?.data?.patients)
                ? res.data.patients
                : Array.isArray(res?.data)
                ? res.data
                : Array.isArray(res)
                ? res
                : [];
            setPatients(list);
            return list;
        } catch (error) {
            console.error('error getting patients', error);
            if (!silent) setPatients([]);
            return [];
        } finally {
            if (!silent) setLoading((current) => ({ ...current, patients: false }));
        }
    }, [token]);

    const getAllDoctor = useCallback(async (silent = false) => {
        if (!token) return [];
        if (!silent) setLoading((current) => ({ ...current, doctors: true }));
        try {
            const getalldoctor = await getDoctors(token);
            console.log('getting all doctor', getalldoctor);
            setDoctors(getalldoctor);
            return getalldoctor;
        } catch (error) {
            console.log('error', error);
            return [];
        } finally {
            if (!silent) setLoading((current) => ({ ...current, doctors: false }));
        }
    }, [token]);

    const getAllAppointments = useCallback(async (silent = false) => {
        if (!token) return [];
        if (!silent) setLoading((current) => ({ ...current, appointments: true }));
        try {
            const res = await getAppointments(token);
            console.log('getting all appointments', res);
            const list = res?.data || res || [];
            setAppointments(list);
            return list;
        } catch (error) {
            console.log('error getting appointments', error);
            return [];
        } finally {
            if (!silent) setLoading((current) => ({ ...current, appointments: false }));
        }
    }, [token]);

    const getAllPrescriptions = useCallback(async (silent = false) => {
        if (!token) return [];
        if (!silent) setLoading((current) => ({ ...current, prescriptions: true }));
        try {
            const res = await getPrescriptions(token);
            const prescriptions = res?.data || res?.prescriptions || res || [];
            const list = Array.isArray(prescriptions) ? prescriptions : [];
            setPrescriptions(list);
            return list;
        } catch (error) {
            console.log('error getting prescriptions', error);
            if (!silent) setPrescriptions([]);
            return [];
        } finally {
            if (!silent) setLoading((current) => ({ ...current, prescriptions: false }));
        }
    }, [token]);

    const PatientCreate = useCallback(async (formData) => {
        try {
            const res = await CreatePatient(formData, token);
            const created = res?.data || res || { ...formData, _id: 'temp_' + Date.now() };
            // Instant optimistic update (0ms)
            setPatients((prev) => {
                const isObj = prev && typeof prev === 'object' && Array.isArray(prev.data);
                const list = isObj ? prev.data : (Array.isArray(prev) ? prev : []);
                const updated = [created, ...list];
                return isObj ? { ...prev, data: updated } : updated;
            });
            getAllPatience(true).catch(() => {});
            return res;
        } catch (error) {
            getAllPatience(true).catch(() => {});
            throw error;
        }
    }, [token, getAllPatience]);

    const PatientEdit = useCallback(async (id, formData) => {
        // Instant optimistic update (0ms)
        setPatients((prev) => {
            const isObj = prev && typeof prev === 'object' && Array.isArray(prev.data);
            const list = isObj ? prev.data : (Array.isArray(prev) ? prev : []);
            const updated = list.map((p) =>
                String(p._id || p.id) === String(id) ? { ...p, ...formData } : p
            );
            return isObj ? { ...prev, data: updated } : updated;
        });

        try {
            const res = await EditPatients(token, id, formData);
            getAllPatience(true).catch(() => {});
            return res;
        } catch (error) {
            getAllPatience(true).catch(() => {});
            throw error;
        }
    }, [token, getAllPatience]);

    const CreateDoctor = useCallback(async (formData) => {
        try {
            const response = await AddDoctor(token, formData);
            const created = response?.data || response || { ...formData, _id: 'temp_' + Date.now() };
            // Instant optimistic update (0ms)
            setDoctors((prev) => {
                const isObj = prev && typeof prev === 'object' && Array.isArray(prev.data);
                const list = isObj ? prev.data : (Array.isArray(prev) ? prev : []);
                const updated = [created, ...list];
                return isObj ? { ...prev, data: updated } : updated;
            });
            getAllDoctor(true).catch(() => {});
            return response;
        } catch (err) {
            getAllDoctor(true).catch(() => {});
            throw err;
        }
    }, [token, getAllDoctor]);

    const AppointmentCreate = useCallback(async (formData) => {
        try {
            const response = await createAppointment(token, formData);
            const created = response?.data || response || { ...formData, _id: 'temp_' + Date.now() };
            // Instant optimistic update (0ms)
            setAppointments((prev) => {
                const isObj = prev && typeof prev === 'object' && Array.isArray(prev.data);
                const list = isObj ? prev.data : (Array.isArray(prev) ? prev : []);
                const updated = [created, ...list];
                return isObj ? { ...prev, data: updated } : updated;
            });
            getAllAppointments(true).catch(() => {});
            return response;
        } catch (err) {
            getAllAppointments(true).catch(() => {});
            throw err;
        }
    }, [token, getAllAppointments]);

    const AppointmentUpdate = useCallback(async (fomdata, id) => {
        // Instant optimistic update (0ms)
        setAppointments((prev) => {
            const isObj = prev && typeof prev === 'object' && Array.isArray(prev.data);
            const list = isObj ? prev.data : (Array.isArray(prev) ? prev : []);
            const updated = list.map((a) =>
                String(a._id || a.id) === String(id) ? { ...a, ...fomdata } : a
            );
            return isObj ? { ...prev, data: updated } : updated;
        });

        try {
            const res = await updateAppointment(token, id, fomdata);
            getAllAppointments(true).catch(() => {});
            return res;
        } catch (error) {
            console.error('error updating appointment', error);
            getAllAppointments(true).catch(() => {});
            throw error;
        }
    }, [token, getAllAppointments]);

    const AppointmentDelete = useCallback(async (id) => {
        // Instant optimistic removal (0ms)
        setAppointments((prev) => {
            const isObj = prev && typeof prev === 'object' && Array.isArray(prev.data);
            const list = isObj ? prev.data : (Array.isArray(prev) ? prev : []);
            const updated = list.filter((a) => String(a._id || a.id) !== String(id));
            return isObj ? { ...prev, data: updated } : updated;
        });

        try {
            const res = await deleteAppointment(token, id);
            toast.success("Appointment deleted successfully!");
            getAllAppointments(true).catch(() => {});
            return res;
        } catch (error) {
            console.log('error deleting appointment', error);
            if (!error?._toastShown) {
                const msg = error?.response?.data?.message || error?.message || "Failed to delete appointment.";
                toast.error(msg);
            }
            getAllAppointments(true).catch(() => {});
            throw error;
        }
    }, [token, getAllAppointments]);

    const PatientDelete = useCallback(async (id) => {
        // Instant optimistic removal (0ms)
        setPatients((prev) => {
            const isObj = prev && typeof prev === 'object' && Array.isArray(prev.data);
            const list = isObj ? prev.data : (Array.isArray(prev) ? prev : []);
            const updated = list.filter((p) => String(p._id || p.id) !== String(id));
            return isObj ? { ...prev, data: updated } : updated;
        });

        try {
            await DeletePatient(token, id);
            toast.success("Patient deleted successfully!");
            getAllPatience(true).catch(() => {});
        } catch (error) {
            console.log('error deleting patient', error);
            if (!error?._toastShown) {
                const msg = error?.response?.data?.message || error?.message || "Failed to delete patient.";
                toast.error(msg);
            }
            getAllPatience(true).catch(() => {});
            throw error;
        }
    }, [token, getAllPatience]);

    const DoctorEdit = useCallback(async (id, formData) => {
        const finaldata = {
            ...formData,
            working_days: typeof formData.working_days === 'string'
                ? formData.working_days
                : Array.isArray(formData.working_days)
                    ? formData.working_days.join(', ')
                    : ''
        };

        // Instant optimistic update (0ms)
        setDoctors((prev) => {
            const isObj = prev && typeof prev === 'object' && Array.isArray(prev.data);
            const list = isObj ? prev.data : (Array.isArray(prev) ? prev : []);
            const updated = list.map((d) =>
                String(d._id || d.id) === String(id) ? { ...d, ...finaldata } : d
            );
            return isObj ? { ...prev, data: updated } : updated;
        });

        try {
            const res = await axiosInstance.post(`/doctors/${id}`, finaldata, {
                headers: { authorization: `Bearer ${token}` }
            });
            getAllDoctor(true).catch(() => {});
            return res.data;
        } catch (error) {
            console.log('error editing doctor', error);
            getAllDoctor(true).catch(() => {});
            throw error;
        }
    }, [token, getAllDoctor]);

    const DoctorDelete = useCallback(async (id) => {
        // Instant optimistic removal (0ms)
        setDoctors((prev) => {
            const isObj = prev && typeof prev === 'object' && Array.isArray(prev.data);
            const list = isObj ? prev.data : (Array.isArray(prev) ? prev : []);
            const updated = list.filter((d) => String(d._id || d.id) !== String(id));
            return isObj ? { ...prev, data: updated } : updated;
        });

        try {
            await axiosInstance.post(`/doctors/delete/${id}`, {}, {
                headers: { authorization: `Bearer ${token}` }
            });
            toast.success("Doctor deleted successfully!");
            getAllDoctor(true).catch(() => {});
        } catch (error) {
            console.log('error deleting doctor', error);
            if (!error?._toastShown) {
                const msg = error?.response?.data?.message || error?.message || "Failed to delete doctor.";
                toast.error(msg);
            }
            getAllDoctor(true).catch(() => {});
            throw error;
        }
    }, [token, getAllDoctor]);

    const syncStaffPermissions = useCallback(async () => {
        if (!token) return;
        try {
            const res = await getStaff(token);
            const staffList = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
            if (!staffList.length) return;

            const raw = localStorage.getItem('user');
            const parsed = raw ? (typeof raw === 'string' ? JSON.parse(raw) : raw) : null;
            const cu = parsed?.data?.user || parsed?.user || parsed?.data?.staff || parsed?.staff || parsed?.data || parsed;

            const email = (cu?.email || '').toLowerCase().trim();
            const uid = String(cu?._id || cu?.id || '');
            const name = (cu?.name || cu?.fullName || '').toLowerCase().trim();

            const matched = staffList.find((s) => {
                const sEmail = (s.email || '').toLowerCase().trim();
                const sEmpId = String(s.employeeuserId || '');
                const sId = String(s._id || s.id || '');
                const sName = (s.fullName || s.name || '').toLowerCase().trim();

                return (
                    (email && sEmail && sEmail === email) ||
                    (uid && sEmpId && sEmpId === uid) ||
                    (uid && sId && sId === uid) ||
                    (name && sName && sName === name)
                );
            });

            if (matched && Array.isArray(matched.permissions)) {
                const expanded = expandStaffPermissions(matched.permissions);
                // Prevent state update if permissions are identical
                setStaffPermissions((prev) => {
                    if (
                        Array.isArray(prev) &&
                        prev.length === expanded.length &&
                        prev.every((val, idx) => val === expanded[idx])
                    ) {
                        return prev;
                    }
                    return expanded;
                });

                // Update localStorage so rbac.js getCurrentUser() picks it up immediately
                try {
                    if (raw) {
                        const parsedUser = typeof raw === 'string' ? JSON.parse(raw) : raw;
                        const applyUpdate = (target) => {
                            if (target && typeof target === 'object') {
                                target.permissions = expanded;
                                if (matched.employment) target.employment = matched.employment;
                                if (matched.designation) target.designation = matched.designation;
                            }
                        };

                        if (parsedUser.data?.user) applyUpdate(parsedUser.data.user);
                        if (parsedUser.user) applyUpdate(parsedUser.user);
                        if (parsedUser.data?.staff) applyUpdate(parsedUser.data.staff);
                        if (parsedUser.staff) applyUpdate(parsedUser.staff);
                        if (parsedUser.data && !parsedUser.data.user) applyUpdate(parsedUser.data);

                        localStorage.setItem('user', JSON.stringify(parsedUser));
                    }
                } catch (e) {
                    console.error('Error saving updated permissions to localStorage:', e);
                }
            }
        } catch (error) {
            console.warn('Could not sync staff permissions:', error);
        }
    }, [token]);

    useEffect(() => {
        if (!token) {
            setDashboardLoading(false);
            return;
        }

        setDashboardLoading(true);
        Promise.allSettled([
            getAllPatience(),
            getAllDoctor(),
            getAllAppointments(),
            getAllPrescriptions(),
            syncStaffPermissions()
        ]).finally(() => setDashboardLoading(false));
    }, [token, getAllPatience, getAllDoctor, getAllAppointments, getAllPrescriptions, syncStaffPermissions]);

    const contextValue = useMemo(() => ({
        user, setUser, token, currentUser, userRole, canAccess, hasPermission,
        isDoctor, currentDoctor, isDoctorAppointment, isDoctorPrescription, isDoctorSkinChart, isDoctorInvoice, isDoctorPatient,
        selectedPatientData, setSelectedPatientData,
        Patients, PatientCreate, PatientEdit, PatientDelete, getAllPatience,
        CreateDoctor, Doctors, DoctorEdit, DoctorDelete,
        Appointments, AppointmentCreate, getAllAppointments,
        Prescriptions, getAllPrescriptions, dashboardLoading, loading,
        setIsEditClick, isEditClick, AppointmentUpdate, AppointmentDelete,
        setIsAuthenticated, isAuthenticated,
        syncStaffPermissions, staffPermissions
    }), [
        user, token, currentUser, userRole, canAccess, hasPermission,
        isDoctor, currentDoctor, isDoctorAppointment, isDoctorPrescription, isDoctorSkinChart, isDoctorInvoice, isDoctorPatient,
        selectedPatientData, Patients, PatientCreate, PatientEdit, PatientDelete, getAllPatience,
        CreateDoctor, Doctors, DoctorEdit, DoctorDelete,
        Appointments, AppointmentCreate, getAllAppointments,
        Prescriptions, getAllPrescriptions, dashboardLoading, loading,
        isEditClick, AppointmentUpdate, AppointmentDelete,
        isAuthenticated, syncStaffPermissions, staffPermissions
    ]);

    return (
        <ContextProvider.Provider value={contextValue}>
            {children}
        </ContextProvider.Provider>
    );
}

export default StoreManagement;

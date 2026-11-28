/**
 * School Management System - Student Management Module
 * Handles all student CRUD operations, search, filtering, and UI interactions
 */

// ========================================
// STATE MANAGEMENT
// ========================================
const state = {
    students: [],
    teachers: [],
    currentTab: 'students',
    searchQuery: '',
    gradeFilter: '',
    teacherSearchQuery: '',
    subjectFilter: '',
    departmentFilter: '',
    editingStudentId: null,
    deletingStudentId: null,
    editingTeacherId: null,
    deletingTeacherId: null,
    nextId: 1
};

// ========================================
// DOM ELEMENTS - Cached for performance
// ========================================
const elements = {
    // Navigation
    navButtons: document.querySelectorAll('.nav-btn'),
    tabContents: document.querySelectorAll('.tab-content'),

    // Student tab
    addStudentBtn: document.getElementById('add-student-btn'),
    studentSearch: document.getElementById('student-search'),
    gradeFilter: document.getElementById('grade-filter'),
    studentsTbody: document.getElementById('students-tbody'),

    // Teacher tab
    addTeacherBtn: document.getElementById('add-teacher-btn'),
    teacherSearch: document.getElementById('teacher-search'),
    subjectFilter: document.getElementById('subject-filter'),
    departmentFilter: document.getElementById('department-filter'),
    teachersTbody: document.getElementById('teachers-tbody'),

    // Modals
    studentModal: document.getElementById('student-modal'),
    teacherModal: document.getElementById('teacher-modal'),
    confirmModal: document.getElementById('confirm-modal'),
    modalTitle: document.getElementById('modal-title'),
    teacherModalTitle: document.getElementById('teacher-modal-title'),
    studentForm: document.getElementById('student-form'),
    teacherForm: document.getElementById('teacher-form'),
    closeModalBtn: document.getElementById('close-modal'),
    closeTeacherModalBtn: document.getElementById('close-teacher-modal'),
    cancelBtn: document.getElementById('cancel-btn'),
    teacherCancelBtn: document.getElementById('teacher-cancel-btn'),
    confirmCancelBtn: document.getElementById('confirm-cancel'),
    confirmDeleteBtn: document.getElementById('confirm-delete'),

    // Student form fields
    studentId: document.getElementById('student-id'),
    studentName: document.getElementById('student-name'),
    studentGrade: document.getElementById('student-grade'),
    studentSection: document.getElementById('student-section'),
    studentEmail: document.getElementById('student-email'),
    studentPhone: document.getElementById('student-phone'),
    studentAddress: document.getElementById('student-address'),

    // Teacher form fields
    teacherId: document.getElementById('teacher-id'),
    teacherName: document.getElementById('teacher-name'),
    teacherSubject: document.getElementById('teacher-subject'),
    teacherDepartment: document.getElementById('teacher-department'),
    teacherQualification: document.getElementById('teacher-qualification'),
    teacherExperience: document.getElementById('teacher-experience'),
    teacherEmail: document.getElementById('teacher-email'),
    teacherPhone: document.getElementById('teacher-phone'),
    teacherHireDate: document.getElementById('teacher-hire-date'),
};

// ========================================
// UTILITY FUNCTIONS
// ========================================

/**
 * Generate a unique ID for new students
 * @returns {number} Unique ID
 */
function generateId() {
    return state.nextId++;
}

/**
 * Format grade number to display string
 * @param {number} grade - Grade number
 * @returns {string} Formatted grade string
 */
function formatGrade(grade) {
    return `Grade ${grade}`;
}

/**
 * Escape HTML to prevent XSS
 * @param {string} text - Text to escape
 * @returns {string} Escaped text
 */
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/**
 * Show a modal by removing hidden class
 * @param {HTMLElement} modal - Modal element to show
 */
function showModal(modal) {
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    // Focus first focusable element for accessibility
    const focusable = modal.querySelector('button, input, select, textarea');
    if (focusable) focusable.focus();
}

/**
 * Hide a modal by adding hidden class
 * @param {HTMLElement} modal - Modal element to hide
 */
function hideModal(modal) {
    modal.classList.add('hidden');
    document.body.style.overflow = '';
}

/**
 * Reset the student form to default state
 */
function resetStudentForm() {
    elements.studentForm.reset();
    elements.studentId.value = '';
    elements.modalTitle.textContent = 'Add Student';
    state.editingStudentId = null;
}

/**
 * Validate student form data
 * @param {FormData} formData - Form data to validate
 * @returns {Object} Validation result { isValid: boolean, errors: string[] }
 */
function validateStudentForm(formData) {
    const errors = [];
    const name = formData.get('name')?.trim();
    const grade = formData.get('grade');
    const email = formData.get('email')?.trim();

    if (!name) {
        errors.push('Name is required');
    } else if (name.length < 2) {
        errors.push('Name must be at least 2 characters');
    }

    if (!grade) {
        errors.push('Grade is required');
    }

    if (email && !isValidEmail(email)) {
        errors.push('Please enter a valid email address');
    }

    return {
        isValid: errors.length === 0,
        errors
    };
}

/**
 * Validate email format
 * @param {string} email - Email to validate
 * @returns {boolean} Whether email is valid
 */
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

/**
 * Reset the teacher form to default state
 */
function resetTeacherForm() {
    elements.teacherForm.reset();
    elements.teacherId.value = '';
    elements.teacherModalTitle.textContent = 'Add Teacher';
    state.editingTeacherId = null;
}

/**
 * Validate teacher form data
 * @param {FormData} formData - Form data to validate
 * @returns {Object} Validation result { isValid: boolean, errors: string[] }
 */
function validateTeacherForm(formData) {
    const errors = [];
    const name = formData.get('name')?.trim();
    const subject = formData.get('subject');
    const email = formData.get('email')?.trim();
    const experience = formData.get('experience');

    if (!name) {
        errors.push('Name is required');
    } else if (name.length < 2) {
        errors.push('Name must be at least 2 characters');
    }

    if (!subject) {
        errors.push('Subject is required');
    }

    if (email && !isValidEmail(email)) {
        errors.push('Please enter a valid email address');
    }

    if (experience && (isNaN(experience) || experience < 0 || experience > 50)) {
        errors.push('Experience must be a number between 0 and 50');
    }

    return {
        isValid: errors.length === 0,
        errors
    };
}

/**
 * Show validation errors on form
 * @param {string[]} errors - Array of error messages
 */
function showFormErrors(errors) {
    // Remove existing error messages
    document.querySelectorAll('.form-error').forEach(el => el.remove());

    errors.forEach(error => {
        // Create error element
        const errorEl = document.createElement('div');
        errorEl.className = 'form-error';
        errorEl.style.color = 'var(--color-danger)';
        errorEl.style.fontSize = 'var(--font-size-xs)';
        errorEl.style.marginTop = 'var(--space-1)';
        errorEl.textContent = error;

        // Find the first invalid field and append error after it
        const firstInvalid = elements.studentForm.querySelector('input:invalid, select:invalid, textarea:invalid');
        if (firstInvalid) {
            firstInvalid.parentNode.appendChild(errorEl);
            firstInvalid.focus();
        }
    });
}

// ========================================
// DATA OPERATIONS (CRUD)
// ========================================

/**
 * Load students from localStorage
 */
function loadStudents() {
    const stored = localStorage.getItem('school_students');
    if (stored) {
        try {
            state.students = JSON.parse(stored);
            // Update nextId to avoid conflicts
            const maxId = Math.max(...state.students.map(s => s.id), 0);
            state.nextId = maxId + 1;
        } catch (e) {
            console.error('Failed to parse students from localStorage:', e);
            state.students = [];
        }
    } else {
        // Sample data for demonstration
        state.students = [
            { id: 1, name: 'Alice Johnson', grade: 10, section: 'A', email: 'alice@school.edu', phone: '555-0101', address: '123 Main St, Springfield' },
            { id: 2, name: 'Bob Smith', grade: 11, section: 'B', email: 'bob@school.edu', phone: '555-0102', address: '456 Oak Ave, Springfield' },
            { id: 3, name: 'Carol Williams', grade: 9, section: 'A', email: 'carol@school.edu', phone: '555-0103', address: '789 Pine Rd, Springfield' },
            { id: 4, name: 'David Brown', grade: 12, section: 'C', email: 'david@school.edu', phone: '555-0104', address: '321 Elm St, Springfield' },
            { id: 5, name: 'Emma Davis', grade: 10, section: 'B', email: 'emma@school.edu', phone: '555-0105', address: '654 Maple Dr, Springfield' },
        ];
        state.nextId = 6;
        saveStudents();
    }
}

/**
 * Save students to localStorage
 */
function saveStudents() {
    try {
        localStorage.setItem('school_students', JSON.stringify(state.students));
    } catch (e) {
        console.error('Failed to save students to localStorage:', e);
    }
}

/**
 * Get filtered students based on search and grade filter
 * @returns {Array} Filtered student array
 */
function getFilteredStudents() {
    return state.students.filter(student => {
        const matchesSearch = student.name.toLowerCase().includes(state.searchQuery.toLowerCase()) ||
                              student.email.toLowerCase().includes(state.searchQuery.toLowerCase()) ||
                              student.phone.includes(state.searchQuery);
        const matchesGrade = !state.gradeFilter || student.grade === parseInt(state.gradeFilter);
        return matchesSearch && matchesGrade;
    });
}

/**
 * Create a new student
 * @param {Object} studentData - Student data object
 * @returns {Object} Created student with ID
 */
function createStudent(studentData) {
    const student = {
        id: generateId(),
        ...studentData,
        grade: parseInt(studentData.grade),
        createdAt: new Date().toISOString()
    };
    state.students.push(student);
    saveStudents();
    return student;
}

/**
 * Update an existing student
 * @param {number} id - Student ID
 * @param {Object} studentData - Updated student data
 * @returns {Object|null} Updated student or null if not found
 */
function updateStudent(id, studentData) {
    const index = state.students.findIndex(s => s.id === id);
    if (index === -1) return null;

    state.students[index] = {
        ...state.students[index],
        ...studentData,
        grade: parseInt(studentData.grade),
        updatedAt: new Date().toISOString()
    };
    saveStudents();
    return state.students[index];
}

/**
 * Delete a student by ID
 * @param {number} id - Student ID to delete
 * @returns {boolean} Whether deletion was successful
 */
function deleteStudent(id) {
    const index = state.students.findIndex(s => s.id === id);
    if (index === -1) return false;

    state.students.splice(index, 1);
    saveStudents();
    return true;
}

/**
 * Get a student by ID
 * @param {number} id - Student ID
 * @returns {Object|null} Student object or null
 */
function getStudent(id) {
    return state.students.find(s => s.id === id) || null;
}

// ========================================
// TEACHER DATA OPERATIONS (CRUD)
// ========================================

/**
 * Load teachers from localStorage
 */
function loadTeachers() {
    const stored = localStorage.getItem('school_teachers');
    if (stored) {
        try {
            state.teachers = JSON.parse(stored);
            // Update nextId to avoid conflicts
            const maxId = Math.max(...state.teachers.map(t => t.id), 0);
            state.nextId = Math.max(state.nextId, maxId + 1);
        } catch (e) {
            console.error('Failed to parse teachers from localStorage:', e);
            state.teachers = [];
        }
    } else {
        // Sample data for demonstration
        state.teachers = [
            { id: 1, name: 'Dr. Robert Anderson', subject: 'Mathematics', department: 'STEM', qualification: 'Ph.D', experience: 15, email: 'anderson@school.edu', phone: '555-0201', hireDate: '2010-08-15' },
            { id: 2, name: 'Prof. Maria Garcia', subject: 'Science', department: 'STEM', qualification: 'M.Sc', experience: 12, email: 'garcia@school.edu', phone: '555-0202', hireDate: '2013-01-20' },
            { id: 3, name: 'Mr. James Wilson', subject: 'English', department: 'Humanities', qualification: 'M.A', experience: 10, email: 'wilson@school.edu', phone: '555-0203', hireDate: '2015-09-01' },
            { id: 4, name: 'Ms. Sarah Thompson', subject: 'History', department: 'Humanities', qualification: 'M.A', experience: 8, email: 'thompson@school.edu', phone: '555-0204', hireDate: '2017-08-22' },
            { id: 5, name: 'Mr. Michael Chen', subject: 'Computer Science', department: 'STEM', qualification: 'M.Ed', experience: 6, email: 'chen@school.edu', phone: '555-0205', hireDate: '2019-01-10' },
        ];
        state.nextId = Math.max(state.nextId, 6);
        saveTeachers();
    }
}

/**
 * Save teachers to localStorage
 */
function saveTeachers() {
    try {
        localStorage.setItem('school_teachers', JSON.stringify(state.teachers));
    } catch (e) {
        console.error('Failed to save teachers to localStorage:', e);
    }
}

/**
 * Get filtered teachers based on search and filters
 * @returns {Array} Filtered teacher array
 */
function getFilteredTeachers() {
    return state.teachers.filter(teacher => {
        const matchesSearch = teacher.name.toLowerCase().includes(state.teacherSearchQuery.toLowerCase()) ||
                              teacher.email.toLowerCase().includes(state.teacherSearchQuery.toLowerCase()) ||
                              teacher.phone.includes(state.teacherSearchQuery) ||
                              teacher.subject.toLowerCase().includes(state.teacherSearchQuery.toLowerCase());
        const matchesSubject = !state.subjectFilter || teacher.subject === state.subjectFilter;
        const matchesDepartment = !state.departmentFilter || teacher.department === state.departmentFilter;
        return matchesSearch && matchesSubject && matchesDepartment;
    });
}

/**
 * Create a new teacher
 * @param {Object} teacherData - Teacher data object
 * @returns {Object} Created teacher with ID
 */
function createTeacher(teacherData) {
    const teacher = {
        id: generateId(),
        ...teacherData,
        experience: parseInt(teacherData.experience) || 0,
        createdAt: new Date().toISOString()
    };
    state.teachers.push(teacher);
    saveTeachers();
    return teacher;
}

/**
 * Update an existing teacher
 * @param {number} id - Teacher ID
 * @param {Object} teacherData - Updated teacher data
 * @returns {Object|null} Updated teacher or null if not found
 */
function updateTeacher(id, teacherData) {
    const index = state.teachers.findIndex(t => t.id === id);
    if (index === -1) return null;

    state.teachers[index] = {
        ...state.teachers[index],
        ...teacherData,
        experience: parseInt(teacherData.experience) || 0,
        updatedAt: new Date().toISOString()
    };
    saveTeachers();
    return state.teachers[index];
}

/**
 * Delete a teacher by ID
 * @param {number} id - Teacher ID to delete
 * @returns {boolean} Whether deletion was successful
 */
function deleteTeacher(id) {
    const index = state.teachers.findIndex(t => t.id === id);
    if (index === -1) return false;

    state.teachers.splice(index, 1);
    saveTeachers();
    return true;
}

/**
 * Get a teacher by ID
 * @param {number} id - Teacher ID
 * @returns {Object|null} Teacher object or null
 */
function getTeacher(id) {
    return state.teachers.find(t => t.id === id) || null;
}

// ========================================
// RENDER FUNCTIONS
// ========================================

/**
 * Render the student table with current filtered data
 */
function renderStudentTable() {
    const students = getFilteredStudents();
    const tbody = elements.studentsTbody;

    if (students.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" class="empty-state">
                    <div class="empty-state-icon">👥</div>
                    <p>${state.students.length === 0 ? 'No students yet. Click "Add Student" to get started.' : 'No students match your search criteria.'}</p>
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = students.map(student => `
        <tr data-id="${student.id}">
            <td>${student.id}</td>
            <td>${escapeHtml(student.name)}</td>
            <td>${formatGrade(student.grade)}${student.section ? ` - Section ${student.section}` : ''}</td>
            <td>${escapeHtml(student.email) || '<span style="color: var(--color-text-light);">—</span>'}</td>
            <td>${escapeHtml(student.phone) || '<span style="color: var(--color-text-light);">—</span>'}</td>
            <td>${escapeHtml(student.address) || '<span style="color: var(--color-text-light);">—</span>'}</td>
            <td>
                <div style="display: flex; gap: var(--space-1);">
                    <button class="action-btn edit" data-action="edit" data-id="${student.id}" title="Edit">✏️</button>
                    <button class="action-btn delete" data-action="delete" data-id="${student.id}" title="Delete">🗑️</button>
                </div>
            </td>
        </tr>
    `).join('');
}

/**
 * Populate form with student data for editing
 * @param {Object} student - Student object
 */
function populateForm(student) {
    elements.studentId.value = student.id;
    elements.studentName.value = student.name;
    elements.studentGrade.value = student.grade;
    elements.studentSection.value = student.section || '';
    elements.studentEmail.value = student.email || '';
    elements.studentPhone.value = student.phone || '';
    elements.studentAddress.value = student.address || '';
    elements.modalTitle.textContent = 'Edit Student';
    state.editingStudentId = student.id;
}

// ========================================
// TEACHER RENDER FUNCTIONS
// ========================================

/**
 * Render the teacher table with current filtered data
 */
function renderTeacherTable() {
    const teachers = getFilteredTeachers();
    const tbody = elements.teachersTbody;

    if (teachers.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" class="empty-state">
                    <div class="empty-state-icon">👨‍🏫</div>
                    <p>${state.teachers.length === 0 ? 'No teachers yet. Click "Add Teacher" to get started.' : 'No teachers match your search criteria.'}</p>
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = teachers.map(teacher => `
        <tr data-id="${teacher.id}">
            <td>${teacher.id}</td>
            <td>${escapeHtml(teacher.name)}</td>
            <td>${escapeHtml(teacher.subject)}</td>
            <td>${escapeHtml(teacher.department)}</td>
            <td>${escapeHtml(teacher.email) || '<span style="color: var(--color-text-light);">—</span>'}</td>
            <td>${escapeHtml(teacher.phone) || '<span style="color: var(--color-text-light);">—</span>'}</td>
            <td>${teacher.hireDate ? new Date(teacher.hireDate).toLocaleDateString() : '<span style="color: var(--color-text-light);">—</span>'}</td>
            <td>
                <div style="display: flex; gap: var(--space-1);">
                    <button class="action-btn edit" data-action="edit-teacher" data-id="${teacher.id}" title="Edit">✏️</button>
                    <button class="action-btn delete" data-action="delete-teacher" data-id="${teacher.id}" title="Delete">🗑️</button>
                </div>
            </td>
        </tr>
    `).join('');
}

/**
 * Populate form with teacher data for editing
 * @param {Object} teacher - Teacher object
 */
function populateTeacherForm(teacher) {
    elements.teacherId.value = teacher.id;
    elements.teacherName.value = teacher.name;
    elements.teacherSubject.value = teacher.subject;
    elements.teacherDepartment.value = teacher.department || '';
    elements.teacherQualification.value = teacher.qualification || '';
    elements.teacherExperience.value = teacher.experience || '';
    elements.teacherEmail.value = teacher.email || '';
    elements.teacherPhone.value = teacher.phone || '';
    elements.teacherHireDate.value = teacher.hireDate || '';
    elements.teacherModalTitle.textContent = 'Edit Teacher';
    state.editingTeacherId = teacher.id;
}

// ========================================
// EVENT HANDLERS
// ========================================

/**
 * Handle tab navigation
 * @param {string} tabName - Tab to switch to
 */
function switchTab(tabName) {
    state.currentTab = tabName;

    // Update nav buttons
    elements.navButtons.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tabName);
    });

    // Update tab content visibility
    elements.tabContents.forEach(content => {
        content.classList.toggle('active', content.id === `${tabName}-tab`);
    });
}

/**
 * Handle add student button click
 */
function handleAddStudent() {
    resetStudentForm();
    showModal(elements.studentModal);
}

/**
 * Handle edit student button click
 * @param {number} id - Student ID to edit
 */
function handleEditStudent(id) {
    const student = getStudent(id);
    if (student) {
        populateForm(student);
        showModal(elements.studentModal);
    }
}

/**
 * Handle delete student button click
 * @param {number} id - Student ID to delete
 */
function handleDeleteStudent(id) {
    const student = getStudent(id);
    if (student) {
        state.deletingStudentId = id;
        document.getElementById('confirm-message').textContent =
            `Are you sure you want to delete "${student.name}"? This action cannot be undone.`;
        showModal(elements.confirmModal);
    }
}

/**
 * Handle form submission (create or update)
 * @param {Event} e - Submit event
 */
function handleFormSubmit(e) {
    e.preventDefault();

    const formData = new FormData(elements.studentForm);
    const validation = validateStudentForm(formData);

    if (!validation.isValid) {
        showFormErrors(validation.errors);
        return;
    }

    const studentData = {
        name: formData.get('name').trim(),
        grade: formData.get('grade'),
        section: formData.get('section'),
        email: formData.get('email').trim(),
        phone: formData.get('phone').trim(),
        address: formData.get('address').trim()
    };

    if (state.editingStudentId) {
        updateStudent(state.editingStudentId, studentData);
    } else {
        createStudent(studentData);
    }

    hideModal(elements.studentModal);
    renderStudentTable();
}

/**
 * Handle search input
 * @param {Event} e - Input event
 */
function handleSearch(e) {
    state.searchQuery = e.target.value;
    renderStudentTable();
}

/**
 * Handle grade filter change
 * @param {Event} e - Change event
 */
function handleGradeFilter(e) {
    state.gradeFilter = e.target.value;
    renderStudentTable();
}

// ========================================
// TEACHER EVENT HANDLERS
// ========================================

/**
 * Handle add teacher button click
 */
function handleAddTeacher() {
    resetTeacherForm();
    showModal(elements.teacherModal);
}

/**
 * Handle edit teacher button click
 * @param {number} id - Teacher ID to edit
 */
function handleEditTeacher(id) {
    const teacher = getTeacher(id);
    if (teacher) {
        populateTeacherForm(teacher);
        showModal(elements.teacherModal);
    }
}

/**
 * Handle delete teacher button click
 * @param {number} id - Teacher ID to delete
 */
function handleDeleteTeacher(id) {
    const teacher = getTeacher(id);
    if (teacher) {
        state.deletingTeacherId = id;
        document.getElementById('confirm-message').textContent =
            `Are you sure you want to delete "${teacher.name}"? This action cannot be undone.`;
        showModal(elements.confirmModal);
    }
}

/**
 * Handle teacher form submission (create or update)
 * @param {Event} e - Submit event
 */
function handleTeacherFormSubmit(e) {
    e.preventDefault();

    const formData = new FormData(elements.teacherForm);
    const validation = validateTeacherForm(formData);

    if (!validation.isValid) {
        showFormErrors(validation.errors);
        return;
    }

    const teacherData = {
        name: formData.get('name').trim(),
        subject: formData.get('subject'),
        department: formData.get('department'),
        qualification: formData.get('qualification')?.trim(),
        experience: formData.get('experience'),
        email: formData.get('email')?.trim(),
        phone: formData.get('phone')?.trim(),
        hireDate: formData.get('hireDate')
    };

    if (state.editingTeacherId) {
        updateTeacher(state.editingTeacherId, teacherData);
    } else {
        createTeacher(teacherData);
    }

    hideModal(elements.teacherModal);
    renderTeacherTable();
}

/**
 * Handle teacher search input
 * @param {Event} e - Input event
 */
function handleTeacherSearch(e) {
    state.teacherSearchQuery = e.target.value;
    renderTeacherTable();
}

/**
 * Handle subject filter change
 * @param {Event} e - Change event
 */
function handleSubjectFilter(e) {
    state.subjectFilter = e.target.value;
    renderTeacherTable();
}

/**
 * Handle department filter change
 * @param {Event} e - Change event
 */
function handleDepartmentFilter(e) {
    state.departmentFilter = e.target.value;
    renderTeacherTable();
}

/**
 * Handle confirmation modal delete for teacher
 */
function handleConfirmTeacherDelete() {
    if (state.deletingTeacherId) {
        deleteTeacher(state.deletingTeacherId);
        state.deletingTeacherId = null;
        renderTeacherTable();
    }
    hideModal(elements.confirmModal);
}

/**
 * Handle confirmation modal delete
 */
function handleConfirmDelete() {
    if (state.deletingStudentId) {
        deleteStudent(state.deletingStudentId);
        state.deletingStudentId = null;
        renderStudentTable();
    } else if (state.deletingTeacherId) {
        deleteTeacher(state.deletingTeacherId);
        state.deletingTeacherId = null;
        renderTeacherTable();
    }
    hideModal(elements.confirmModal);
}

/**
 * Handle keyboard events for modals
 * @param {KeyboardEvent} e - Keyboard event
 */
function handleKeydown(e) {
    // Escape key closes modals
    if (e.key === 'Escape') {
        if (!elements.studentModal.classList.contains('hidden')) {
            hideModal(elements.studentModal);
        }
        if (!elements.teacherModal.classList.contains('hidden')) {
            hideModal(elements.teacherModal);
        }
        if (!elements.confirmModal.classList.contains('hidden')) {
            hideModal(elements.confirmModal);
        }
    }
}

/**
 * Handle click outside modal to close
 * @param {MouseEvent} e - Click event
 */
function handleModalOverlayClick(e) {
    if (e.target.classList.contains('modal-overlay')) {
        hideModal(e.target.closest('.modal'));
    }
}

/**
 * Handle action button clicks in table (event delegation)
 * @param {MouseEvent} e - Click event
 */
function handleTableAction(e) {
    const btn = e.target.closest('.action-btn');
    if (!btn) return;

    const id = parseInt(btn.dataset.id);
    const action = btn.dataset.action;

    if (action === 'edit') {
        handleEditStudent(id);
    } else if (action === 'delete') {
        handleDeleteStudent(id);
    } else if (action === 'edit-teacher') {
        handleEditTeacher(id);
    } else if (action === 'delete-teacher') {
        handleDeleteTeacher(id);
    }
}

// ========================================
// INITIALIZATION
// ========================================

/**
 * Initialize the application
 */
function init() {
    // Load data
    loadStudents();
    loadTeachers();

    // Render initial tables
    renderStudentTable();
    renderTeacherTable();

    // ========================================
    // EVENT LISTENERS
    // ========================================

    // Tab navigation
    elements.navButtons.forEach(btn => {
        btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // Add student button
    elements.addStudentBtn.addEventListener('click', handleAddStudent);

    // Add teacher button
    elements.addTeacherBtn.addEventListener('click', handleAddTeacher);

    // Student search and filter
    elements.studentSearch.addEventListener('input', handleSearch);
    elements.gradeFilter.addEventListener('change', handleGradeFilter);

    // Teacher search and filter
    elements.teacherSearch.addEventListener('input', handleTeacherSearch);
    elements.subjectFilter.addEventListener('change', handleSubjectFilter);
    elements.departmentFilter.addEventListener('change', handleDepartmentFilter);

    // Student form submission
    elements.studentForm.addEventListener('submit', handleFormSubmit);

    // Teacher form submission
    elements.teacherForm.addEventListener('submit', handleTeacherFormSubmit);

    // Modal close buttons
    elements.closeModalBtn.addEventListener('click', () => hideModal(elements.studentModal));
    elements.cancelBtn.addEventListener('click', () => hideModal(elements.studentModal));
    elements.closeTeacherModalBtn.addEventListener('click', () => hideModal(elements.teacherModal));
    elements.teacherCancelBtn.addEventListener('click', () => hideModal(elements.teacherModal));
    elements.confirmCancelBtn.addEventListener('click', () => hideModal(elements.confirmModal));
    elements.confirmDeleteBtn.addEventListener('click', handleConfirmDelete);

    // Table action buttons (event delegation)
    elements.studentsTbody.addEventListener('click', handleTableAction);
    elements.teachersTbody.addEventListener('click', handleTableAction);

    // Modal overlay clicks
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
        overlay.addEventListener('click', handleModalOverlayClick);
    });

    // Keyboard events
    document.addEventListener('keydown', handleKeydown);

    console.log('School Management System initialized successfully!');
}

// Start the application when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
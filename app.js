/**
 * School Management System - Student Management Module
 * Handles all student CRUD operations, search, filtering, and UI interactions
 */

// ========================================
// STATE MANAGEMENT
// ========================================
const state = {
    students: [],
    currentTab: 'students',
    searchQuery: '',
    gradeFilter: '',
    editingStudentId: null,
    deletingStudentId: null,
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

    // Modals
    studentModal: document.getElementById('student-modal'),
    confirmModal: document.getElementById('confirm-modal'),
    modalTitle: document.getElementById('modal-title'),
    studentForm: document.getElementById('student-form'),
    closeModalBtn: document.getElementById('close-modal'),
    cancelBtn: document.getElementById('cancel-btn'),
    confirmCancelBtn: document.getElementById('confirm-cancel'),
    confirmDeleteBtn: document.getElementById('confirm-delete'),

    // Form fields
    studentId: document.getElementById('student-id'),
    studentName: document.getElementById('student-name'),
    studentGrade: document.getElementById('student-grade'),
    studentSection: document.getElementById('student-section'),
    studentEmail: document.getElementById('student-email'),
    studentPhone: document.getElementById('student-phone'),
    studentAddress: document.getElementById('student-address'),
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

/**
 * Handle confirmation modal delete
 */
function handleConfirmDelete() {
    if (state.deletingStudentId) {
        deleteStudent(state.deletingStudentId);
        state.deletingStudentId = null;
        renderStudentTable();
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

    // Render initial table
    renderStudentTable();

    // ========================================
    // EVENT LISTENERS
    // ========================================

    // Tab navigation
    elements.navButtons.forEach(btn => {
        btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // Add student button
    elements.addStudentBtn.addEventListener('click', handleAddStudent);

    // Search and filter
    elements.studentSearch.addEventListener('input', handleSearch);
    elements.gradeFilter.addEventListener('change', handleGradeFilter);

    // Form submission
    elements.studentForm.addEventListener('submit', handleFormSubmit);

    // Modal close buttons
    elements.closeModalBtn.addEventListener('click', () => hideModal(elements.studentModal));
    elements.cancelBtn.addEventListener('click', () => hideModal(elements.studentModal));
    elements.confirmCancelBtn.addEventListener('click', () => hideModal(elements.confirmModal));
    elements.confirmDeleteBtn.addEventListener('click', handleConfirmDelete);

    // Table action buttons (event delegation)
    elements.studentsTbody.addEventListener('click', handleTableAction);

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
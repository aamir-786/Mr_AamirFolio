// Admin System - Authentication and Core Functions (Updated to use Supabase Auth)
const AdminSystem = {
  // Initialize admin system
  init: async function() {
    // Initialize auth service if available
    if (typeof AuthService !== 'undefined') {
      AuthService.init();
    }
  },

  // Login using Supabase Auth
  login: async function(email, password) {
    if (typeof AuthService === 'undefined') {
      console.error('AuthService not available');
      return { success: false, error: 'Authentication service not available' };
    }

    const result = await AuthService.signIn(email, password);
    return result;
  },

  // Logout
  logout: async function() {
    if (typeof AuthService !== 'undefined') {
      await AuthService.signOut();
    }
    // Clear any local storage
    sessionStorage.clear();
    localStorage.removeItem('adminAuthenticated');
    localStorage.removeItem('adminUser');
    window.location.href = 'admin.html';
  },

  // Check if authenticated
  isAuthenticated: async function() {
    if (typeof AuthService !== 'undefined') {
      return await AuthService.isAuthenticated();
    }
    // Fallback to session storage for backward compatibility
    return sessionStorage.getItem('adminAuthenticated') === 'true';
  },

  // Change password
  changePassword: async function(newPassword) {
    if (typeof AuthService === 'undefined') {
      return { success: false, error: 'Authentication service not available' };
    }

    const result = await AuthService.updatePassword(newPassword);
    return result;
  },

  // Get current user
  getCurrentUser: async function() {
    if (typeof AuthService !== 'undefined') {
      return await AuthService.getCurrentUser();
    }
    return null;
  },

  // Show section
  showSection: function(section) {
    // Hide all sections
    document.querySelectorAll('.content-section').forEach(sec => {
      sec.classList.remove('active');
    });

    // Remove active from all nav links
    document.querySelectorAll('.nav-link').forEach(link => {
      link.classList.remove('active');
    });

    // Show selected section
    document.getElementById(section + '-section').classList.add('active');
    const activeLink = document.querySelector(`.nav-link[data-section="${section}"]`);
    if (activeLink) activeLink.classList.add('active');
  },

  // Update dashboard overview & sidebar count badges
  updateCounts: function(projectsCount, reviewsCount) {
    if (projectsCount !== null && projectsCount !== undefined) {
      const pBadge = document.getElementById('projectsCountBadge');
      const pStat = document.getElementById('statTotalProjects');
      if (pBadge) pBadge.textContent = projectsCount;
      if (pStat) pStat.textContent = projectsCount;
    }
    if (reviewsCount !== null && reviewsCount !== undefined) {
      const rBadge = document.getElementById('reviewsCountBadge');
      const rStat = document.getElementById('statTotalReviews');
      if (rBadge) rBadge.textContent = reviewsCount;
      if (rStat) rStat.textContent = reviewsCount;
    }
  },

  // Show non-blocking toast notification
  showToast: function(message, type = 'success') {
    const toast = document.getElementById('adminToast');
    if (!toast) {
      alert(message);
      return;
    }
    const icon = type === 'error' ? 'ion-alert-circled' : 'ion-checkmark-circled';
    toast.className = `admin-toast toast-${type} show`;
    toast.innerHTML = `<i class="${icon}" style="font-size: 1.25rem;"></i><span>${this.escapeHtml(message)}</span>`;
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      toast.classList.remove('show');
    }, 3500);
  },

  // Escape HTML special characters
  escapeHtml: function(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
};

// Category Manager - Load categories from JSON
const CategoryManager = {
  categories: [],

  // Normalize category name - merge similar/duplicate categories
  normalizeCategory: function(category) {
    if (!category) return category;
    
    const normalized = category.trim();
    
    // Category mapping: map similar categories to unified names
    const categoryMap = {
      // Web + Python variations
      'Web Design + Python': 'Web + Python',
      'web design + python': 'Web + Python',
      'Web + Python': 'Web + Python',
      'web + python': 'Web + Python',
      'Python Web': 'Web + Python',
      'python web': 'Web + Python',
      
      // Web + PHP variations
      'Web Design + PHP': 'Web + PHP',
      'web design + php': 'Web + PHP',
      'Web + PHP': 'Web + PHP',
      'web + php': 'Web + PHP',
      'PHP Web': 'Web + PHP',
      'php web': 'Web + PHP',
      
      // Web Development variations
      'Web Design': 'Web Development',
      'web design': 'Web Development',
      'Web Development': 'Web Development',
      'web development': 'Web Development',
      'Frontend Development': 'Web Development',
      'frontend development': 'Web Development',
      'Responsive Design': 'Web Development',
      'responsive design': 'Web Development',
      
      // Java Development variations
      'Full Stack Development (MERN Stack)': 'Java Development',
      'full stack development (mern stack)': 'Java Development',
      'Full Stack Development': 'Java Development',
      'full stack development': 'Java Development',
      'MERN Stack': 'Java Development',
      'mern stack': 'Java Development',
      'Full Stack': 'Java Development',
      'full stack': 'Java Development',
      'Software Engineering': 'Java Development',
      'software engineering': 'Java Development',
      'Software Engineering (Java)': 'Java Development',
      'Software Engineering(Java)': 'Java Development',
      'Software Engineering(java)': 'Java Development',
      'Java Programming': 'Java Development',
      'java programming': 'Java Development',
      'Java Development': 'Java Development',
      'java development': 'Java Development',
      'Java Project': 'Java Development',
      'java project': 'Java Development',
      'Java': 'Java Development',
      'java': 'Java Development',
      
      // AI variations - map to Java Development
      'AI': 'Java Development',
      'ai': 'Java Development',
      'Artificial Intelligence': 'Java Development',
      'artificial intelligence': 'Java Development',
      'Machine Learning': 'Java Development',
      'machine learning': 'Java Development',
      'ML': 'Java Development',
      'ml': 'Java Development',
    };
    
    // Check if category should be mapped
    if (categoryMap[normalized]) {
      return categoryMap[normalized];
    }
    
    // Case-insensitive check for common variations
    // Order matters - check most specific first
    const lowerNormalized = normalized.toLowerCase();
    
    // Check for Web + Python (must check before Web Development)
    if (lowerNormalized.includes('python') && (lowerNormalized.includes('web') || lowerNormalized.includes('design'))) {
      return 'Web + Python';
    }
    
    // Check for Web + PHP (must check before Web Development)
    if (lowerNormalized.includes('php') && (lowerNormalized.includes('web') || lowerNormalized.includes('design'))) {
      return 'Web + PHP';
    }
    
    // Check for Java Development / MERN Stack / AI (must check before general web categories)
    if (lowerNormalized.includes('mern') || 
        (lowerNormalized.includes('full stack') && !lowerNormalized.includes('web')) ||
        (lowerNormalized.includes('software engineering')) ||
        (lowerNormalized.includes('java')) ||
        lowerNormalized === 'java' ||
        lowerNormalized.includes('artificial intelligence') || 
        lowerNormalized.includes('machine learning') ||
        lowerNormalized === 'ai' ||
        lowerNormalized === 'ml') {
      return 'Java Development';
    }
    
    // Check for Web Development (general web categories - check last)
    if (lowerNormalized.includes('web development') || 
        lowerNormalized.includes('web design') ||
        lowerNormalized.includes('frontend') ||
        lowerNormalized.includes('responsive design') ||
        (lowerNormalized.includes('web') && !lowerNormalized.includes('python') && !lowerNormalized.includes('php'))) {
      return 'Web Development';
    }
    
    return normalized;
  },

  // Load categories from JSON file
  loadCategories: async function() {
    try {
      const response = await fetch('data/categories.json');
      if (!response.ok) {
        throw new Error('Failed to load categories.json');
      }
      const data = await response.json();
      const rawCategories = data.categories || [];
      
      // Normalize and deduplicate categories
      const normalizedCategories = rawCategories
        .map(cat => this.normalizeCategory(cat))
        .filter((cat, index, self) => self.indexOf(cat) === index && cat); // Remove duplicates and empty
      
      this.categories = normalizedCategories.sort();
      return this.categories;
    } catch (error) {
      console.error('Error loading categories:', error);
      // Fallback categories (normalized)
      this.categories = [
        'Web Development',
        'Java Development',
        'Web + PHP',
        'Web + Python'
      ];
      return this.categories;
    }
  },

  // Populate category dropdown
  populateDropdown: function() {
    const dropdown = document.getElementById('projectCategory');
    if (!dropdown) return;

    dropdown.innerHTML = '<option value="">-- Select Category --</option>';
    this.categories.forEach(category => {
      const option = document.createElement('option');
      option.value = category;
      option.textContent = category;
      dropdown.appendChild(option);
    });
  }
};

// Image Upload Manager
const ImageUploadManager = {
  // Handle image file selection
  handleFileSelect: function(event) {
    const file = event.target.files[0];
    if (!file) {
      // Clear preview if no file selected
      const previewContainer = document.getElementById('imagePreviewContainer');
      if (previewContainer) {
        previewContainer.style.display = 'none';
      }
      const imageInput = document.getElementById('projectImage');
      if (imageInput && !imageInput.value) {
        imageInput.value = '';
      }
      // Clear file data
      if (imageInput) {
        imageInput.dataset.fileData = '';
        imageInput.dataset.fileName = '';
      }
      return;
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image file (JPG, PNG, GIF, etc.)');
      event.target.value = '';
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('Image size should be less than 5MB');
      event.target.value = '';
      return;
    }

    // Show preview
    const reader = new FileReader();
    reader.onload = function(e) {
      const previewContainer = document.getElementById('imagePreviewContainer');
      const preview = document.getElementById('imagePreview');
      const imageUrlInput = document.getElementById('projectImage');
      
      if (preview) {
        preview.src = e.target.result;
      }
      if (previewContainer) {
        previewContainer.style.display = 'block';
      }
      
      // Store file object for upload to Supabase
      if (imageUrlInput) {
        imageUrlInput.dataset.fileData = e.target.result; // For preview
        imageUrlInput.dataset.uploadFile = file.name; // Store filename reference
        // Don't set the input value yet - it will be set after upload to Supabase
        imageUrlInput.value = ''; // Clear manual URL input
      }
    };
    reader.onerror = function() {
      alert('Error reading file. Please try again.');
    };
    reader.readAsDataURL(file);

    // Update file input label scoped to project modal
    const label = document.querySelector('#projectModal .custom-file-label');
    if (label) {
      label.textContent = file.name;
    }
  }
};

// Project Manager - Updated to use Supabase
const ProjectManager = {
  projects: [], // Cache projects

  // Load projects from Supabase
  loadProjects: async function() {
    const container = document.getElementById('projects-list');
    container.innerHTML = '<div class="text-center p-4"><i class="ion-loading-a"></i> Loading projects...</div>';

    try {
      this.projects = await SupabaseService.getProjects();
      AdminSystem.updateCounts(this.projects.length, null);
      
      if (this.projects.length === 0) {
        container.innerHTML = `
          <div class="empty-state">
            <i class="ion-briefcase"></i>
            <h3>No Projects Yet</h3>
            <p>Click "Add New Project" to get started</p>
          </div>
        `;
        return;
      }

      container.innerHTML = this.projects.map((project, index) => `
        <div class="item-card" data-project-id="${project.id || index}">
          <img src="${project.image}" alt="${project.title}" onerror="this.onerror=null; this.src='data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'200\' height=\'200\'%3E%3Crect width=\'200\' height=\'200\' fill=\'%23f0f0f0\'/%3E%3Ctext x=\'50%25\' y=\'50%25\' text-anchor=\'middle\' dy=\'.3em\' fill=\'%23999\' font-family=\'Arial\' font-size=\'14\'%3ENo Image%3C/text%3E%3C/svg%3E'">
          <h4>${project.title}</h4>
          <div class="item-meta">
            <strong>Category:</strong> ${project.category}<br>
            <strong>Date:</strong> ${project.date}
          </div>
          <div class="item-actions">
            <button class="btn btn-sm btn-primary edit-project-btn" data-project-id="${project.id || index}">
              <i class="ion-edit"></i> Edit
            </button>
            <button class="btn btn-sm btn-danger delete-project-btn" data-project-id="${project.id || index}">
              <i class="ion-trash-a"></i> Delete
            </button>
          </div>
        </div>
      `).join('');
      
      // Add event listeners using event delegation
      container.querySelectorAll('.edit-project-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          const projectId = btn.getAttribute('data-project-id');
          this.editProject(projectId);
        });
      });
      
      container.querySelectorAll('.delete-project-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          const projectId = btn.getAttribute('data-project-id');
          this.deleteProject(projectId);
        });
      });
    } catch (error) {
      console.error('Error loading projects:', error);
      container.innerHTML = `
        <div class="alert alert-danger">
          <strong>Error loading projects:</strong> ${error.message || 'Unknown error'}
        </div>
      `;
    }
  },

  // Show add form
  showAddForm: function() {
    document.getElementById('projectId').value = '';
    document.getElementById('projectForm').reset();
    
    // Reset image preview
    const previewContainer = document.getElementById('imagePreviewContainer');
    const preview = document.getElementById('imagePreview');
    if (previewContainer) previewContainer.style.display = 'none';
    if (preview) preview.src = '';
    
    // Clear file input
    const fileInput = document.getElementById('projectImageFile');
    if (fileInput) fileInput.value = '';
    const label = document.querySelector('#projectModal .custom-file-label');
    if (label) label.textContent = 'Choose image file...';
    
    // Clear image URL data
    const imageInput = document.getElementById('projectImage');
    if (imageInput) {
      imageInput.dataset.fileData = '';
      imageInput.dataset.fileName = '';
      imageInput.dataset.uploadFile = '';
    }
    
    // Populate categories
    CategoryManager.populateDropdown();
    
    // Set today's date as default
    const today = new Date().toISOString().split('T')[0];
    const dateInput = document.getElementById('projectDate');
    if (dateInput) dateInput.value = today;
    
    $('#projectModal').modal('show');
  },

  // Edit project
  editProject: function(id) {
    const project = this.projects.find(p => (p.id === id || p.id === parseInt(id)));
    if (!project) {
      alert('Project not found');
      return;
    }
    
    document.getElementById('projectId').value = project.id;
    document.getElementById('projectTitle').value = project.title;
    
    // Populate categories first, then set value
    CategoryManager.populateDropdown();
    const categorySelect = document.getElementById('projectCategory');
    if (categorySelect) {
      // Normalize the project category before setting in dropdown
      const normalizedCategory = CategoryManager.normalizeCategory(project.category);
      // Small delay to ensure dropdown is populated
      setTimeout(() => {
        // Try normalized first, fallback to original if not found
        if (normalizedCategory && Array.from(categorySelect.options).some(opt => opt.value === normalizedCategory)) {
          categorySelect.value = normalizedCategory;
        } else {
          categorySelect.value = project.category;
        }
      }, 100);
    }
    
    // Convert date format if needed (handle both formats)
    let dateValue = project.date;
    if (dateValue && !dateValue.match(/^\d{4}-\d{2}-\d{2}$/)) {
      // If it's in format like "August 2024", convert to date
      try {
        // Try to parse month name format
        const months = ['january', 'february', 'march', 'april', 'may', 'june', 
                       'july', 'august', 'september', 'october', 'november', 'december'];
        const parts = dateValue.toLowerCase().split(' ');
        if (parts.length >= 2) {
          const monthIndex = months.indexOf(parts[0]);
          const year = parseInt(parts[1]);
          if (monthIndex !== -1 && !isNaN(year)) {
            const date = new Date(year, monthIndex, 1);
            dateValue = date.toISOString().split('T')[0];
          }
        }
        
        // If still not valid, try direct Date parsing
        if (!dateValue.match(/^\d{4}-\d{2}-\d{2}$/)) {
          const date = new Date(project.date);
          if (!isNaN(date.getTime())) {
            dateValue = date.toISOString().split('T')[0];
          }
        }
      } catch (e) {
        console.warn('Could not parse date:', project.date);
        // Use current date as fallback
        dateValue = new Date().toISOString().split('T')[0];
      }
    }
    
    const dateInput = document.getElementById('projectDate');
    if (dateInput) dateInput.value = dateValue || '';
    
    const imageInput = document.getElementById('projectImage');
    if (imageInput) {
      imageInput.value = project.image || '';
      // Show image preview if image exists
      if (project.image) {
        const previewContainer = document.getElementById('imagePreviewContainer');
        const preview = document.getElementById('imagePreview');
        if (preview) preview.src = project.image;
        if (previewContainer) previewContainer.style.display = 'block';
      }
    }
    
    document.getElementById('projectUrl').value = project.url || '';
    document.getElementById('projectDescription').value = project.description || '';
    
    // Clear file input
    const fileInput = document.getElementById('projectImageFile');
    if (fileInput) fileInput.value = '';
    const label = document.querySelector('#projectModal .custom-file-label');
    if (label) label.textContent = 'Choose image file...';
    
    // Clear file data
    if (imageInput) {
      imageInput.dataset.fileData = '';
      imageInput.dataset.fileName = '';
      imageInput.dataset.uploadFile = '';
    }
    
    $('#projectModal').modal('show');
  },

  // Save project
  saveProject: async function() {
    const form = document.getElementById('projectForm');
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    // Handle date format conversion from date picker to display format
    const dateInput = document.getElementById('projectDate');
    let formattedDate = '';
    if (dateInput && dateInput.value) {
      const date = new Date(dateInput.value);
      if (!isNaN(date.getTime())) {
        const months = ['January', 'February', 'March', 'April', 'May', 'June', 
                       'July', 'August', 'September', 'October', 'November', 'December'];
        formattedDate = `${months[date.getMonth()]} ${date.getFullYear()}`;
      } else {
        formattedDate = dateInput.value; // Fallback to raw value
      }
    }

    // Handle image upload
    const imageInput = document.getElementById('projectImage');
    const fileInput = document.getElementById('projectImageFile');
    let imagePath = imageInput ? imageInput.value.trim() : '';
    
    // If there's a file uploaded, upload it to Supabase Storage first
    if (fileInput && fileInput.files.length > 0) {
      const file = fileInput.files[0];
      
      // Show loading state
      const saveButton = document.querySelector('#projectModal .btn-primary');
      const originalButtonText = saveButton ? saveButton.textContent : '';
      if (saveButton) {
        saveButton.disabled = true;
        saveButton.textContent = 'Uploading image...';
      }
      
      try {
        // Upload to Supabase Storage
        const uploadResult = await SupabaseService.uploadImage(file, 'project-images');
        
        if (uploadResult.success) {
          // Use the public URL from Supabase Storage
          imagePath = uploadResult.url;
          // Update the image input with the URL
          if (imageInput) {
            imageInput.value = imagePath;
          }
        } else {
          alert('Error uploading image: ' + (uploadResult.error || 'Unknown error'));
          if (saveButton) {
            saveButton.disabled = false;
            saveButton.textContent = originalButtonText;
          }
          return;
        }
      } catch (error) {
        console.error('Error uploading image:', error);
        alert('Error uploading image: ' + (error.message || 'Unknown error'));
        if (saveButton) {
          saveButton.disabled = false;
          saveButton.textContent = originalButtonText;
        }
        return;
      }
      
      // Restore button state
      if (saveButton) {
        saveButton.disabled = false;
        saveButton.textContent = originalButtonText;
      }
    }

    // Validate that either file is uploaded or URL is provided
    if (!imagePath || imagePath.trim() === '') {
      alert('Please upload an image file or provide an image URL/path');
      return;
    }

    // Normalize category before saving
    const rawCategory = document.getElementById('projectCategory').value;
    const normalizedCategory = CategoryManager.normalizeCategory(rawCategory);
    
    const project = {
      title: document.getElementById('projectTitle').value,
      category: normalizedCategory || rawCategory, // Use normalized category, fallback to original if normalization fails
      date: formattedDate,
      image: imagePath,
      url: document.getElementById('projectUrl').value || 'https://github.com/aamir-786',
      description: document.getElementById('projectDescription').value || null
    };

    const id = document.getElementById('projectId').value;
    let result;

    if (id === '') {
      // Add new
      result = await SupabaseService.addProject(project);
    } else {
      // Update existing
      result = await SupabaseService.updateProject(id, project);
    }

    if (result.success) {
      this.loadProjects();
      $('#projectModal').modal('hide');
    } else {
      alert('Error saving project: ' + (result.error || 'Unknown error'));
    }
  },

  // Delete project
  deleteProject: async function(id) {
    // Non-blocking confirmation
    const confirmed = await new Promise((resolve) => {
      setTimeout(() => resolve(confirm('Are you sure you want to delete this project?')), 0);
    });
    
    if (!confirmed) {
      return;
    }

    // Find and update the button to show loading state
    const button = document.querySelector(`.delete-project-btn[data-project-id="${id}"]`);
    const originalText = button ? button.innerHTML : '';
    
    if (button) {
      button.disabled = true;
      button.innerHTML = '<i class="ion-loading-a"></i> Deleting...';
    }

    try {
      // Use setTimeout to ensure UI updates
      await new Promise(resolve => setTimeout(resolve, 0));
      
      const result = await SupabaseService.deleteProject(id);
      
      if (result.success) {
        // Reload projects after a short delay to allow UI to update
        setTimeout(() => {
          this.loadProjects();
        }, 100);
      } else {
        alert('Error deleting project: ' + (result.error || 'Unknown error'));
        if (button) {
          button.disabled = false;
          button.innerHTML = originalText;
        }
      }
    } catch (error) {
      console.error('Delete error:', error);
      alert('Error deleting project: ' + (error.message || 'Unknown error'));
      if (button) {
        button.disabled = false;
        button.innerHTML = originalText;
      }
    }
  }
};

// Review Manager - Updated to use Supabase
const ReviewManager = {
  reviews: [], // Cache reviews
  searchQuery: '',
  eventsBound: false,
  defaultAvatar: 'img/testimonial-2.jpg',

  // Bind review modal, live preview, avatar upload & search listeners once
  initEvents: function() {
    if (this.eventsBound) return;
    this.eventsBound = true;

    const authorInput = document.getElementById('reviewAuthor');
    const roleInput = document.getElementById('reviewRole');
    const imageInput = document.getElementById('reviewImage');
    const textInput = document.getElementById('reviewText');
    const fileInput = document.getElementById('reviewImageFile');
    const searchInput = document.getElementById('reviewSearchInput');

    [authorInput, roleInput, imageInput, textInput].forEach(el => {
      if (el) {
        el.addEventListener('input', () => {
          if (el === imageInput) {
            this.syncPresetSelection(imageInput.value.trim());
          }
          this.updatePreview();
        });
      }
    });

    if (fileInput) {
      fileInput.addEventListener('change', (e) => this.handleAvatarFileSelect(e));
    }

    document.querySelectorAll('.avatar-preset-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const avatarPath = btn.getAttribute('data-avatar');
        if (imageInput) imageInput.value = avatarPath;
        if (fileInput) fileInput.value = '';
        const label = document.querySelector('#reviewModal .custom-file-label');
        if (label) label.textContent = 'Upload client photo (optional)...';
        this.syncPresetSelection(avatarPath);
        this.updatePreview();
      });
    });

    if (searchInput) {
      searchInput.addEventListener('input', () => {
        this.searchQuery = searchInput.value.trim().toLowerCase();
        this.renderReviews();
      });
    }
  },

  // Split "Name, Role" into { name, role }
  parseAuthor: function(authorStr) {
    const raw = (authorStr || '').trim();
    const commaIdx = raw.indexOf(',');
    if (commaIdx === -1) {
      return { name: raw, role: '' };
    }
    return {
      name: raw.slice(0, commaIdx).trim(),
      role: raw.slice(commaIdx + 1).trim()
    };
  },

  // Combine name and optional role into single author string for Supabase schema
  formatAuthor: function(name, role) {
    const cleanName = (name || '').trim();
    const cleanRole = (role || '').trim();
    return cleanRole ? `${cleanName}, ${cleanRole}` : cleanName;
  },

  // Handle local avatar file selection and preview
  handleAvatarFileSelect: function(event) {
    const file = event.target.files[0];
    const label = document.querySelector('#reviewModal .custom-file-label');

    if (!file) {
      if (label) label.textContent = 'Upload client photo (optional)...';
      this.updatePreview();
      return;
    }

    if (!file.type.startsWith('image/')) {
      AdminSystem.showToast('Please select a valid image file (JPG, PNG, WebP, etc.).', 'error');
      event.target.value = '';
      if (label) label.textContent = 'Upload client photo (optional)...';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      AdminSystem.showToast('Avatar image size must be less than 5MB.', 'error');
      event.target.value = '';
      if (label) label.textContent = 'Upload client photo (optional)...';
      return;
    }

    if (label) label.textContent = file.name;
    this.syncPresetSelection('');

    const reader = new FileReader();
    reader.onload = (e) => {
      const previewImg = document.getElementById('reviewPreviewImg');
      if (previewImg) previewImg.src = e.target.result;
    };
    reader.readAsDataURL(file);
  },

  // Highlight preset button matching current path
  syncPresetSelection: function(selectedPath) {
    document.querySelectorAll('.avatar-preset-btn').forEach(btn => {
      const path = btn.getAttribute('data-avatar');
      if (selectedPath && path === selectedPath) {
        btn.classList.add('selected');
      } else {
        btn.classList.remove('selected');
      }
    });
  },

  // Update live preview card in Review Modal
  updatePreview: function() {
    const author = (document.getElementById('reviewAuthor')?.value || '').trim();
    const role = (document.getElementById('reviewRole')?.value || '').trim();
    const imageUrl = (document.getElementById('reviewImage')?.value || '').trim() || this.defaultAvatar;
    const text = (document.getElementById('reviewText')?.value || '').trim();
    const fileInput = document.getElementById('reviewImageFile');

    const previewAuthor = document.getElementById('reviewPreviewAuthor');
    const previewRole = document.getElementById('reviewPreviewRole');
    const previewText = document.getElementById('reviewPreviewText');
    const previewImg = document.getElementById('reviewPreviewImg');
    const charCount = document.getElementById('reviewCharCount');

    if (previewAuthor) previewAuthor.textContent = author || 'Client Name';
    if (previewRole) {
      previewRole.textContent = role || 'Client Review';
      previewRole.style.display = 'block';
    }
    if (previewText) {
      previewText.textContent = text ? `"${text}"` : '"Your client\'s testimonial preview will appear here as you type."';
    }
    if (charCount) {
      charCount.textContent = `${text.length} characters`;
    }
    if (previewImg && (!fileInput || fileInput.files.length === 0)) {
      previewImg.src = imageUrl;
    }
  },

  // Load reviews from Supabase
  loadReviews: async function() {
    const container = document.getElementById('reviews-list');
    container.innerHTML = '<div class="text-center p-4"><i class="ion-loading-a"></i> Loading reviews...</div>';

    try {
      this.reviews = await SupabaseService.getReviews();
      AdminSystem.updateCounts(null, this.reviews.length);
      this.renderReviews();
    } catch (error) {
      console.error('Error loading reviews:', error);
      container.innerHTML = `
        <div class="alert alert-danger">
          <strong>Error loading reviews:</strong> ${AdminSystem.escapeHtml(error.message || 'Unknown error')}
        </div>
      `;
    }
  },

  // Render filtered reviews
  renderReviews: function() {
    const container = document.getElementById('reviews-list');
    if (!container) return;

    const filtered = this.searchQuery
      ? this.reviews.filter(r =>
          (r.author || '').toLowerCase().includes(this.searchQuery) ||
          (r.text || '').toLowerCase().includes(this.searchQuery)
        )
      : this.reviews;

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <i class="ion-star"></i>
          <h3>${this.searchQuery ? 'No Matching Reviews' : 'No Reviews Yet'}</h3>
          <p>${this.searchQuery ? 'Try a different search term.' : 'Click "Add New Review" to add your first client testimonial.'}</p>
        </div>
      `;
      return;
    }

    container.innerHTML = filtered.map((review, index) => {
      const parsed = this.parseAuthor(review.author);
      const reviewId = review.id !== undefined && review.id !== null ? review.id : index;
      const dateStr = review.created_at
        ? new Date(review.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
        : 'Saved Review';

      return `
        <div class="review-card" data-review-id="${AdminSystem.escapeHtml(reviewId)}">
          <div>
            <div class="review-card-top">
              <div class="author-info">
                <img src="${AdminSystem.escapeHtml(review.image || this.defaultAvatar)}" alt="${AdminSystem.escapeHtml(parsed.name)}" onerror="this.src='${this.defaultAvatar}'">
                <div>
                  <div class="author-name">${AdminSystem.escapeHtml(parsed.name)}</div>
                  ${parsed.role ? `<span class="author-platform">${AdminSystem.escapeHtml(parsed.role)}</span>` : ''}
                </div>
              </div>
              <div class="review-stars" title="5 out of 5 stars">★★★★★</div>
            </div>
            <div class="review-text">"${AdminSystem.escapeHtml(review.text)}"</div>
          </div>
          <div>
            <div class="review-footer-meta">
              <span><i class="ion-ios-calendar-outline mr-1"></i>${AdminSystem.escapeHtml(dateStr)}</span>
              <span>ID #${AdminSystem.escapeHtml(reviewId)}</span>
            </div>
            <div class="item-actions">
              <button class="btn btn-sm btn-primary edit-review-btn" data-review-id="${AdminSystem.escapeHtml(reviewId)}">
                <i class="ion-edit"></i> Edit
              </button>
              <button class="btn btn-sm btn-danger delete-review-btn" data-review-id="${AdminSystem.escapeHtml(reviewId)}">
                <i class="ion-trash-a"></i> Delete
              </button>
            </div>
          </div>
        </div>
      `;
    }).join('');

    container.querySelectorAll('.edit-review-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        this.editReview(btn.getAttribute('data-review-id'));
      });
    });

    container.querySelectorAll('.delete-review-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        this.deleteReview(btn.getAttribute('data-review-id'));
      });
    });
  },

  // Show add form
  showAddForm: function() {
    this.initEvents();
    document.getElementById('reviewId').value = '';
    document.getElementById('reviewForm').reset();

    const titleEl = document.getElementById('reviewModalTitle');
    if (titleEl) titleEl.innerHTML = '<i class="ion-star mr-2"></i>Add New Review';

    const imageInput = document.getElementById('reviewImage');
    if (imageInput) imageInput.value = this.defaultAvatar;

    const fileInput = document.getElementById('reviewImageFile');
    if (fileInput) fileInput.value = '';
    const label = document.querySelector('#reviewModal .custom-file-label');
    if (label) label.textContent = 'Upload client photo (optional)...';

    this.syncPresetSelection(this.defaultAvatar);
    this.updatePreview();
    $('#reviewModal').modal('show');
  },

  // Edit review
  editReview: function(id) {
    this.initEvents();
    const review = this.reviews.find(r => String(r.id) === String(id));
    if (!review) {
      AdminSystem.showToast('Review not found.', 'error');
      return;
    }

    const titleEl = document.getElementById('reviewModalTitle');
    if (titleEl) titleEl.innerHTML = '<i class="ion-edit mr-2"></i>Edit Review';

    const parsed = this.parseAuthor(review.author);
    document.getElementById('reviewId').value = review.id;
    document.getElementById('reviewAuthor').value = parsed.name;
    document.getElementById('reviewRole').value = parsed.role;
    document.getElementById('reviewImage').value = review.image || this.defaultAvatar;
    document.getElementById('reviewText').value = review.text || '';

    const fileInput = document.getElementById('reviewImageFile');
    if (fileInput) fileInput.value = '';
    const label = document.querySelector('#reviewModal .custom-file-label');
    if (label) label.textContent = 'Upload client photo (optional)...';

    this.syncPresetSelection(review.image || this.defaultAvatar);
    this.updatePreview();
    $('#reviewModal').modal('show');
  },

  // Save review
  saveReview: async function() {
    const form = document.getElementById('reviewForm');
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const authorName = document.getElementById('reviewAuthor').value.trim();
    const authorRole = document.getElementById('reviewRole')?.value.trim() || '';
    const textVal = document.getElementById('reviewText').value.trim();

    if (!authorName || !textVal) {
      AdminSystem.showToast('Please enter both the client name and review text.', 'error');
      return;
    }

    const saveBtn = document.getElementById('saveReviewBtn');
    const originalBtnHtml = saveBtn ? saveBtn.innerHTML : '';
    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.innerHTML = '<i class="ion-loading-a mr-1"></i> Saving...';
    }

    try {
      const fileInput = document.getElementById('reviewImageFile');
      const imageInput = document.getElementById('reviewImage');
      let imagePath = (imageInput?.value || '').trim() || this.defaultAvatar;

      if (fileInput && fileInput.files.length > 0) {
        if (saveBtn) saveBtn.innerHTML = '<i class="ion-loading-a mr-1"></i> Uploading photo...';
        const uploadResult = await SupabaseService.uploadImage(fileInput.files[0], 'review-images');
        if (!uploadResult.success) {
          AdminSystem.showToast('Error uploading avatar: ' + (uploadResult.error || 'Unknown error'), 'error');
          return;
        }
        imagePath = uploadResult.url;
        if (imageInput) imageInput.value = imagePath;
      }

      if (saveBtn) saveBtn.innerHTML = '<i class="ion-loading-a mr-1"></i> Saving review...';

      const review = {
        author: this.formatAuthor(authorName, authorRole),
        image: imagePath,
        text: textVal
      };

      const id = document.getElementById('reviewId').value;
      const isEdit = id !== '';
      const result = isEdit
        ? await SupabaseService.updateReview(id, review)
        : await SupabaseService.addReview(review);

      if (result.success) {
        await this.loadReviews();
        $('#reviewModal').modal('hide');
        AdminSystem.showToast(isEdit ? 'Review updated successfully!' : 'New review added successfully!', 'success');
      } else {
        AdminSystem.showToast('Error saving review: ' + (result.error || 'Unknown error'), 'error');
      }
    } catch (error) {
      console.error('Error in saveReview:', error);
      AdminSystem.showToast('Error saving review: ' + (error.message || 'Unknown error'), 'error');
    } finally {
      if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.innerHTML = originalBtnHtml;
      }
    }
  },

  // Delete review
  deleteReview: async function(id) {
    const confirmed = await new Promise((resolve) => {
      setTimeout(() => resolve(confirm('Are you sure you want to delete this review?')), 0);
    });

    if (!confirmed) {
      return;
    }

    const button = document.querySelector(`.delete-review-btn[data-review-id="${id}"]`);
    const originalText = button ? button.innerHTML : '';

    if (button) {
      button.disabled = true;
      button.innerHTML = '<i class="ion-loading-a"></i> Deleting...';
    }

    try {
      await new Promise(resolve => setTimeout(resolve, 0));
      const result = await SupabaseService.deleteReview(id);

      if (result.success) {
        await this.loadReviews();
        AdminSystem.showToast('Review deleted successfully.', 'success');
      } else {
        AdminSystem.showToast('Error deleting review: ' + (result.error || 'Unknown error'), 'error');
        if (button) {
          button.disabled = false;
          button.innerHTML = originalText;
        }
      }
    } catch (error) {
      console.error('Delete error:', error);
      AdminSystem.showToast('Error deleting review: ' + (error.message || 'Unknown error'), 'error');
      if (button) {
        button.disabled = false;
        button.innerHTML = originalText;
      }
    }
  }
};

// Initialize on page load
AdminSystem.init();

// Initialize Supabase client when available
if (typeof SupabaseService !== 'undefined') {
  // SupabaseService is loaded from supabase-service.js
}


import { INITIAL_COURSES, INITIAL_USER, INITIAL_MOCK_STUDENTS } from './mock-data.js';
import { GoogleDriveService } from './gdrive-service.js';

// Application State
const state = {
  courses: [],
  user: {}
};

// Admin Active Editor State
let editingCourseId = null;
let builderLessons = [];

// Load State from LocalStorage or initialize with Mock Data
function initStore() {
  const cachedCourses = localStorage.getItem('courses');
  const cachedUser = localStorage.getItem('user');

  if (cachedCourses && cachedUser) {
    try {
      const parsedCourses = JSON.parse(cachedCourses);
      const parsedUser = JSON.parse(cachedUser);

      // Check if we need to migrate/force upgrade from the old courses
      const hasOldCourses = parsedCourses.some(c => c.id === 'frontend-arch' || c.id === 'ui-design-system' || c.id === 'gdrive-saas');
      const lacksPdfSchema = parsedCourses.length > 0 && !parsedCourses.some(c => 'pdfUrl' in c);
      
      if (hasOldCourses || lacksPdfSchema) {
        state.courses = INITIAL_COURSES;
        state.user = INITIAL_USER;
        saveState();
      } else {
        state.courses = parsedCourses;
        state.user = parsedUser;
        
        // Ensure settings block exists
        if (!state.user.settings) {
          state.user.settings = {
            googleMeetLink: "https://meet.google.com/abc-defg-hij",
            razorpayKeyId: "",
            upiId: "aishwaryadorlestarz@oksbi"
          };
          saveState();
        }
      }
    } catch (e) {
      state.courses = INITIAL_COURSES;
      state.user = INITIAL_USER;
      saveState();
    }
  } else {
    state.courses = INITIAL_COURSES;
    state.user = INITIAL_USER;
    saveState();
  }
}

function saveState() {
  localStorage.setItem('courses', JSON.stringify(state.courses));
  localStorage.setItem('user', JSON.stringify(state.user));
}

// Enrollments Database Manager for Administrator Dashboard
function loadEnrollments() {
  let enrollments = localStorage.getItem('student_enrollments');
  if (!enrollments) {
    enrollments = INITIAL_MOCK_STUDENTS;
    localStorage.setItem('student_enrollments', JSON.stringify(enrollments));
  } else {
    enrollments = JSON.parse(enrollments);
  }
  return enrollments;
}

function appendEnrollment(studentName, studentEmail, courseId, courseTitle, amount, method) {
  const enrollments = loadEnrollments();
  enrollments.unshift({
    name: studentName,
    email: studentEmail,
    courseId: courseId,
    courseTitle: courseTitle,
    amount: amount,
    date: new Date().toISOString(),
    method: method
  });
  localStorage.setItem('student_enrollments', JSON.stringify(enrollments));
}

// Router System with Role Guards
const routes = {
  'catalog': renderCatalog,
  'dashboard': renderDashboard,
  'course': renderCoursePlayer,
  'checkout': renderCheckout,
  'admin': renderAdmin,
  'about': renderAbout,
  'contact': renderContact
};

function router() {
  const hash = window.location.hash || '#catalog';
  let route = 'catalog';
  let param = null;

  if (hash.startsWith('#')) {
    const parts = hash.slice(1).split('/');
    route = parts[0];
    param = parts[1] || null;
  }

  // Active User session values
  const isLoggedIn = state.user && state.user.isLoggedIn;
  const userRole = state.user?.role || 'student';

  // Role Routing Guard Blocks
  if (route === 'admin') {
    if (!isLoggedIn || userRole !== 'admin') {
      window.location.hash = '#catalog';
      alert('Access Denied: You must be logged in as the Administrator to view this console.');
      return;
    }
  }

  if (route === 'dashboard' || route === 'course') {
    if (!isLoggedIn) {
      window.location.hash = '#catalog';
      openLoginModal();
      alert('Access Restricted: Please login to enter the console.');
      return;
    }

    if (userRole === 'student') {
      const hasPurchased = state.user?.purchasedCourses && state.user.purchasedCourses.length > 0;
      if (!hasPurchased) {
        window.location.hash = '#catalog';
        alert('Access Restricted: You must enroll in at least one course to access the console or player.');
        return;
      }
    }
  }

  if (route === 'checkout') {
    if (!isLoggedIn) {
      window.location.hash = '#catalog';
      openLoginModal();
      alert('Access Restricted: Please login to checkout.');
      return;
    }
  }

  // Update navigation active states and visibility
  document.querySelectorAll('.nav-link').forEach(link => {
    if (link.getAttribute('data-route') === route) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });

  // Admin center navbar link visibility
  const adminNavLink = document.getElementById('nav-admin-link');
  if (adminNavLink) {
    if (isLoggedIn && userRole === 'admin') {
      adminNavLink.style.display = 'flex';
    } else {
      adminNavLink.style.display = 'none';
    }
  }

  // Student Console navbar link visibility (Paid students only)
  const dashboardNavLink = document.getElementById('nav-dashboard-link');
  if (dashboardNavLink) {
    const isStudent = isLoggedIn && userRole === 'student';
    const hasPurchased = state.user?.purchasedCourses && state.user.purchasedCourses.length > 0;
    if (isStudent && hasPurchased) {
      dashboardNavLink.style.display = 'flex';
    } else {
      dashboardNavLink.style.display = 'none';
    }
  }

  const appRoot = document.getElementById('app');
  if (!appRoot) return;
  appRoot.innerHTML = '';
  
  // Render Auth indicators
  renderNavAuth();
  
  // Conditional WhatsApp trigger for students
  updateWhatsAppVisibility();

  // Call route renderer
  const renderer = routes[route] || renderCatalog;
  try {
    renderer(appRoot, param);
  } catch (error) {
    console.error("Rendering error:", error);
    appRoot.innerHTML = `
      <div class="dashboard-block" style="text-align:center; padding:3rem 1rem;">
        <i class="fa-solid fa-triangle-exclamation" style="font-size:3rem; color:var(--error);"></i>
        <h3 style="margin-top:1rem;">App Rendering Exception</h3>
        <p style="color:var(--text-secondary); margin-top:0.5rem; font-size:0.9rem;">${error.message}</p>
        <button class="btn btn-cyber btn-sm" id="btn-force-reset" style="margin-top:1.5rem;">Reset App Data Cache</button>
      </div>
    `;
    
    const resetBtn = document.getElementById('btn-force-reset');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        localStorage.clear();
        window.location.reload();
      });
    }
  }
}

// Nav Header Auth Section
function renderNavAuth() {
  const authSection = document.getElementById('nav-auth-section');
  if (!authSection) return;
  
  if (state.user && state.user.isLoggedIn) {
    authSection.innerHTML = `
      <div style="display:flex; align-items:center; gap:0.75rem;">
        <div style="display:flex; align-items:center; gap: 0.5rem; background:rgba(0,240,255,0.04); padding:0.4rem 0.8rem; border-radius:var(--radius-full); border: 1px solid var(--border-glass)">
          <i class="${state.user.role === 'admin' ? 'fa-solid fa-user-shield' : 'fa-solid fa-user-astronaut'}" style="color:var(--accent); font-size:1.1rem;"></i>
          <span style="font-size:0.85rem; font-weight:600; color:var(--text-primary); max-width: 100px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${state.user.name}</span>
        </div>
        <button class="logout-btn-header" id="btn-logout-trigger"><i class="fa-solid fa-power-off"></i> Logout</button>
      </div>
    `;
    
    // Bind logout click
    const logoutBtn = document.getElementById('btn-logout-trigger');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        state.user.isLoggedIn = false;
        saveState();
        alert('You have logged out.');
        window.location.hash = '#catalog';
        router();
      });
    }
  } else {
    authSection.innerHTML = `
      <button class="btn btn-cyber btn-sm" id="btn-login-trigger"><i class="fa-solid fa-right-to-bracket"></i> Login</button>
    `;
    
    // Bind login click
    const loginBtn = document.getElementById('btn-login-trigger');
    if (loginBtn) {
      loginBtn.addEventListener('click', openLoginModal);
    }
  }
}

// Login Modal Triggers
function openLoginModal() {
  const modal = document.getElementById('login-modal-overlay');
  if (modal) modal.classList.add('open');
}

function closeLoginModal() {
  const modal = document.getElementById('login-modal-overlay');
  if (modal) {
    modal.classList.remove('open');
    const errContainer = document.getElementById('login-error-container');
    if (errContainer) errContainer.style.display = 'none';
  }
}

// WhatsApp Visibility Controller (Paid student checks)
function updateWhatsAppVisibility() {
  const bubble = document.getElementById('whatsapp-float-bubble');
  if (!bubble) return;
  
  const hasPurchased = state.user && state.user.isLoggedIn && state.user.role === 'student' && state.user.purchasedCourses && state.user.purchasedCourses.length > 0;
  if (hasPurchased) {
    bubble.style.display = 'flex';
  } else {
    bubble.style.display = 'none';
  }
}

// Route Renderers

// 1. Catalog / Landing Page
function renderCatalog(container) {
  let courseCardsHTML = '';
  
  state.courses.forEach(course => {
    const isUserAdmin = state.user?.isLoggedIn && state.user?.role === 'admin';
    
    let actionButton = '';
    if (isUserAdmin) {
      actionButton = `<button class="btn btn-cyber btn-sm" onclick="window.location.hash='#admin'"><i class="fa-solid fa-screwdriver-wrench"></i> Modify</button>`;
    } else {
      actionButton = `<a href="#checkout/${course.id}" class="btn btn-primary btn-sm">Enroll Now (₹${course.price.toLocaleString('en-IN')})</a>`;
    }

    courseCardsHTML += `
      <div class="card fade-in">
        <div class="card-image-wrapper">
          <img class="card-image" src="${course.thumbnail}" alt="${course.title}" onerror="this.src='https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=600&q=80'">
          ${course.badge ? `<span class="card-badge">${course.badge}</span>` : ''}
        </div>
        <div class="card-body">
          <span class="card-category">${course.category}</span>
          <h3 class="card-title">${course.title}</h3>
          <p class="card-instructor">Instructor: ${course.instructor}</p>
          
          <p style="font-size:0.9rem; color:var(--text-secondary); margin-bottom:1.25rem; flex-grow:1;">
            ${course.description.substring(0, 120)}...
          </p>

          <div class="card-meta">
            <span class="card-rating">
              <i class="fa-solid fa-star"></i> ${course.rating} (${course.reviews} reviews)
            </span>
            <span><i class="fa-solid fa-microchip"></i> ${course.difficulty}</span>
          </div>

          <div class="card-footer">
            <div class="card-price-container">
              <span class="card-price">₹${course.price.toLocaleString('en-IN')}</span>
              ${course.originalPrice ? `<span class="card-original-price">₹${course.originalPrice.toLocaleString('en-IN')}</span>` : ''}
            </div>
            ${actionButton}
          </div>
        </div>
      </div>
    `;
  });

  container.innerHTML = `
    <section class="hero fade-in">
      <h1>Elevate Your Digital Skills with <span class="gradient-text">OHROS</span></h1>
      <p>Secure training playlists hosted on Google Drive. Access your student dashboard, track your syllabus checkpoint progress, and learn under dedicated live mentorship.</p>
      <div style="display:flex; justify-content:center; gap:1.25rem;">
        <button class="btn btn-primary" onclick="window.location.hash='#dashboard'">My Student Console</button>
        <button class="btn btn-cyber" onclick="document.getElementById('catalog-grid').scrollIntoView({behavior: 'smooth'})">Explore Programs</button>
      </div>
    </section>

    <!-- Syllabus Catalog -->
    <section class="catalog-section fade-in" id="catalog-grid">
      <div class="section-header">
        <h2>Curated Masterclasses</h2>
        <span style="color: var(--accent); font-weight: 600; font-size: 0.9rem; font-family: 'Fira Code', monospace;">&bull; ${state.courses.length} courses loaded</span>
      </div>
      <div class="course-grid">
        ${courseCardsHTML}
      </div>
    </section>

    <!-- Ohros Multimedia Agency Showcase (www.ohrosmmc.com data) -->
    <section class="catalog-section fade-in" style="border-top:1px solid var(--border-glass); padding-top:4rem; text-align:center;">
      <span style="color:var(--cyber-pink); font-size:0.8rem; font-weight:800; letter-spacing:0.15em; text-transform:uppercase;">Ohros Multimedia Company (Ohros MMC)</span>
      <h2 style="font-size:2.5rem; margin-top:0.5rem; margin-bottom:1rem;">Strategic Creative Operations</h2>
      <p style="color:var(--text-secondary); max-width:700px; margin:0 auto 3rem auto; font-size:0.95rem;">
        Besides our training programs, Ohros MMC is a premier creative agency and creative operations house delivering strategic media operations for enterprise and corporate brands.
      </p>
      
      <div class="agency-card-layout">
        <div class="agency-service-card">
          <i class="fa-solid fa-briefcase"></i>
          <h4>Business Consultancy</h4>
          <p>Bespoke operational optimization, business scaling models, and market entry advisory for industrial brands.</p>
        </div>
        
        <div class="agency-service-card">
          <i class="fa-solid fa-magnifying-glass-chart"></i>
          <h4>Marketing Research</h4>
          <p>Comprehensive consumer analytics, detailed competitor tracking maps, and target audience behavior analysis.</p>
        </div>
        
        <div class="agency-service-card">
          <i class="fa-solid fa-bullseye"></i>
          <h4>Digital Marketing</h4>
          <p>Full-scale advertising funnels, lead-generation campaigns, brand positioning, and social optimization.</p>
        </div>
        
        <div class="agency-service-card">
          <i class="fa-solid fa-laptop-code"></i>
          <h4>Enterprise Web Dev & SEO</h4>
          <p>High-performance web applications, responsive databases, and semantic SEO schemas to dominate search rankings.</p>
        </div>
      </div>
    </section>
  `;
}

// 2. Student Dashboard
function renderDashboard(container) {
  // If user is Admin, direct them to Catalog/Admin Center
  if (state.user && state.user.role === 'admin') {
    container.innerHTML = `
      <div class="dashboard-block" style="text-align:center; padding:5rem 2rem; max-width:600px; margin:4rem auto;">
        <i class="fa-solid fa-user-shield" style="font-size:4rem; color:var(--accent); margin-bottom:1.5rem;"></i>
        <h2>Logged In as Administrator</h2>
        <p style="color:var(--text-secondary); margin-top:0.5rem; margin-bottom:2rem;">The Student Console is only for student accounts. Click below to view administrative controls, student list, and revenue logs.</p>
        <a href="#admin" class="btn btn-cyber">Enter Admin Center</a>
      </div>
    `;
    return;
  }

  const enrolledCount = state.user?.purchasedCourses?.length || 0;
  const completedCount = Object.keys(state.user?.progress || {}).length;
  const purchasedCoursesDetails = state.courses.filter(c => state.user?.purchasedCourses?.includes(c.id));
  
  let enrolledCoursesHTML = '';
  if (purchasedCoursesDetails.length === 0) {
    enrolledCoursesHTML = `
      <div style="text-align:center; padding: 4rem 2rem; background:rgba(0,240,255,0.01); border: 1px dashed var(--border-glass); border-radius: var(--radius-md);">
        <i class="fa-solid fa-graduation-cap" style="font-size:3rem; color:var(--text-muted); margin-bottom:1.5rem;"></i>
        <h4 style="margin-bottom:0.5rem; font-size:1.25rem;">No Subscriptions Active</h4>
        <p style="color:var(--text-secondary); margin-bottom:2rem; font-size:0.9rem;">You have not unlocked any training syllabus yet.</p>
        <a href="#catalog" class="btn btn-cyber btn-sm">Browse Programs</a>
      </div>
    `;
  } else {
    purchasedCoursesDetails.forEach(course => {
      let totalLessons = 0;
      let completedLessons = 0;
      
      course.syllabus.forEach(chap => {
        chap.lessons.forEach(lesson => {
          totalLessons++;
          if (state.user?.progress?.[lesson.id]) {
            completedLessons++;
          }
        });
      });
      
      const percent = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
      
      enrolledCoursesHTML += `
        <div class="purchased-item">
          <img class="purchased-img" src="${course.thumbnail}" alt="${course.title}" onerror="this.src='https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=600&q=80'">
          <div class="purchased-info">
            <h4 class="purchased-title">${course.title}</h4>
            <div class="progress-container">
              <div class="progress-bar-bg">
                <div class="progress-bar" style="width: ${percent}%"></div>
              </div>
              <span class="progress-percent">${percent}%</span>
            </div>
            <span style="font-size:0.8rem; color:var(--text-secondary);">${completedLessons} of ${totalLessons} modules completed</span>
          </div>
          <a href="#course/${course.id}" class="btn btn-secondary btn-sm">Enter Classroom <i class="fa-solid fa-angle-right"></i></a>
        </div>
      `;
    });
  }

  // Transactions Logs
  let transactionsHTML = '';
  const txHistory = state.user?.transactions || [];
  if (txHistory.length === 0) {
    transactionsHTML = `
      <tr>
        <td colspan="5" style="text-align:center; color:var(--text-muted); padding:2rem;">No logs found.</td>
      </tr>
    `;
  } else {
    txHistory.forEach(tx => {
      const formattedDate = new Date(tx.date).toLocaleDateString(undefined, {
        year: 'numeric', month: 'short', day: 'numeric'
      });
      transactionsHTML += `
        <tr>
          <td><strong style="color:var(--accent); font-family:'Fira Code', monospace; font-size:0.8rem;">${tx.id}</strong></td>
          <td>${tx.courseTitle}</td>
          <td>${formattedDate}</td>
          <td>₹${tx.amount.toLocaleString('en-IN')}</td>
          <td><span class="status-badge status-success"><i class="fa-solid fa-circle-check"></i> ${tx.status}</span></td>
        </tr>
      `;
    });
  }

  // Google Meet Widget (Show only if they have courses)
  let meetWidgetHTML = '';
  const googleMeetLink = state.user?.settings?.googleMeetLink;
  if (enrolledCount > 0 && googleMeetLink) {
    meetWidgetHTML = `
      <div class="live-session-widget fade-in">
        <div>
          <div class="live-badge">
            <span class="live-indicator-pulse"></span> Live Mentorship Session
          </div>
          <h4 style="font-size:1.1rem; font-weight:700;">Google Meet Classroom</h4>
          <p style="font-size:0.8rem; color:var(--text-secondary); margin-top:0.25rem;">Connect live with instructors to clear doubts and view live builds.</p>
        </div>
        <a href="${googleMeetLink}" target="_blank" class="btn btn-cyber btn-sm" style="border-radius: var(--radius-sm);">
          <i class="fa-solid fa-video"></i> Launch Session
        </a>
      </div>
    `;
  }

  // Sidebar Recommendations
  const notPurchasedCourses = state.courses.filter(c => !state.user?.purchasedCourses?.includes(c.id)).slice(0, 2);
  let recommendedHTML = '';
  
  if (notPurchasedCourses.length === 0) {
    recommendedHTML = `<p style="color:var(--text-muted); font-size:0.85rem;">You are enrolled in all available Ohros tracks!</p>`;
  } else {
    notPurchasedCourses.forEach(course => {
      recommendedHTML += `
        <div style="background:rgba(0, 240, 255, 0.01); border:1px solid var(--border-glass); padding:1rem; border-radius:var(--radius-md); display:flex; flex-direction:column; gap:0.5rem; margin-bottom:1rem;">
          <h4 style="font-size:0.9rem; font-weight:700; color:var(--text-primary);">${course.title}</h4>
          <p style="font-size:0.75rem; color:var(--text-secondary);">Instructor: ${course.instructor}</p>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-top:0.5rem;">
            <span style="font-weight:800; color:var(--accent);">₹${course.price.toLocaleString('en-IN')}</span>
            <a href="#checkout/${course.id}" class="btn btn-primary btn-sm" style="padding:0.35rem 0.75rem; font-size:0.75rem;">Enroll</a>
          </div>
        </div>
      `;
    });
  }

  container.innerHTML = `
    <div class="fade-in" style="margin-bottom:2rem; border-bottom: 1px solid var(--border-glass); padding-bottom:1.5rem;">
      <h2 style="font-size:2rem; margin-bottom:0.25rem;">Student Console // ${state.user?.name || 'Student'}</h2>
      <p style="color:var(--text-secondary); font-family: 'Fira Code', monospace; font-size: 0.8rem;">Status: Authorized Student Account</p>
    </div>

    <!-- Live Classroom Widget -->
    ${meetWidgetHTML}

    <div class="dashboard-grid fade-in">
      <!-- Left Column: Stats & Enrollment -->
      <div>
        <div class="dashboard-stats">
          <div class="stat-card">
            <span class="stat-label">Active Syllabus</span>
            <span class="stat-value">${enrolledCount}</span>
          </div>
          <div class="stat-card">
            <span class="stat-label">Modules Done</span>
            <span class="stat-value">${completedCount}</span>
          </div>
          <div class="stat-card">
            <span class="stat-label">Total Invested</span>
            <span class="stat-value">₹${(txHistory.reduce((sum, tx) => sum + tx.amount, 0)).toLocaleString('en-IN')}</span>
          </div>
        </div>

        <div class="dashboard-block">
          <h3><i class="fa-solid fa-graduation-cap" style="color:var(--accent);"></i> Unlocked Curriculums</h3>
          <div class="purchased-courses-list">
            ${enrolledCoursesHTML}
          </div>
        </div>

        <div class="dashboard-block">
          <h3><i class="fa-solid fa-receipt" style="color:var(--accent);"></i> Verified Billing Ledgers</h3>
          <div class="table-container">
            <table class="transaction-table">
              <thead>
                <tr>
                  <th>Transaction ID</th>
                  <th>Syllabus Item</th>
                  <th>Timestamp</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                ${transactionsHTML}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Right Column: Assistance & Recommendations -->
      <div>
        <div class="dashboard-block" style="background:linear-gradient(135deg, rgba(139, 92, 246, 0.1) 0%, rgba(0, 240, 255, 0.1) 100%);">
          <h3 style="font-size:1.2rem; margin-bottom:0.75rem;"><i class="fa-solid fa-shield-halved" style="color:var(--accent);"></i> Academic Profile</h3>
          <p style="font-size:0.85rem; color:var(--text-secondary); margin-bottom:1rem;">Account Identifier:<br><strong style="color:white; font-family:'Fira Code', monospace;">${state.user?.email || 'N/A'}</strong></p>
          
          ${enrolledCount > 0 ? `
            <div style="padding-top:1rem; border-top:1px solid rgba(255,255,255,0.1); font-size:0.85rem;">
              <p style="color:var(--success); font-weight:700;"><i class="fa-brands fa-whatsapp"></i> Chat Support Active</p>
              <p style="color:var(--text-secondary); margin-top:0.25rem; font-size:0.8rem;">Click the pulsing WhatsApp bubble on the bottom right to direct questions and verify syllabus tasks directly with your mentor.</p>
            </div>
          ` : ''}
        </div>

        <div class="dashboard-block">
          <h3>Recommended Tracks</h3>
          ${recommendedHTML}
        </div>
      </div>
    </div>
  `;
}

// 3. Course Player Page
function renderCoursePlayer(container, courseId) {
  if (!courseId) {
    window.location.hash = '#catalog';
    return;
  }

  const course = state.courses.find(c => c.id === courseId);
  if (!course) {
    container.innerHTML = `<div class="dashboard-block text-center">Course not found. <a href="#catalog">Back to Catalog</a></div>`;
    return;
  }

  const isEnrolled = state.user?.purchasedCourses?.includes(course.id);
  if (!isEnrolled) {
    container.innerHTML = `
      <div class="dashboard-block" style="text-align:center; padding:5rem 2rem; max-width:600px; margin:2rem auto;">
        <i class="fa-solid fa-lock" style="font-size:4rem; color:var(--cyber-pink); margin-bottom:1.5rem; filter:drop-shadow(0 0 10px var(--cyber-pink-glow));"></i>
        <h2>Syllabus Access Locked</h2>
        <p style="color:var(--text-secondary); margin-bottom:2rem; margin-top:0.5rem;">Purchase this syllabus module to unlock the Google Drive streaming playlist and direct whatsapp assistance.</p>
        <a href="#checkout/${course.id}" class="btn btn-primary">Enroll Course (₹${course.price.toLocaleString('en-IN')})</a>
      </div>
    `;
    return;
  }

  let activeLesson = null;
  const activeLessonId = localStorage.getItem(`active_lesson_${course.id}`);
  
  if (activeLessonId) {
    course.syllabus.forEach(chap => {
      chap.lessons.forEach(l => {
        if (l.id === activeLessonId) activeLesson = l;
      });
    });
  }

  if (!activeLesson && course.syllabus.length > 0 && course.syllabus[0].lessons.length > 0) {
    activeLesson = course.syllabus[0].lessons[0];
  }

  let playlistItemsHTML = '';
  if (course.googleMeetLink) {
    playlistItemsHTML += `
      <a href="${course.googleMeetLink}" target="_blank" class="live-playlist-item">
        <div class="live-playlist-indicator"></div>
        <div class="live-playlist-info">
          <div class="live-playlist-title">🔴 JOIN LIVE SESSION</div>
          <div class="live-playlist-subtitle"><i class="fa-solid fa-video"></i> Google Meet Room</div>
        </div>
      </a>
    `;
  }

  course.syllabus.forEach((chapter) => {
    playlistItemsHTML += `
      <div style="font-size: 0.75rem; font-weight: 700; color: var(--text-muted); text-transform: uppercase; margin-top: 1rem; margin-bottom: 0.25rem; padding: 0 0.5rem; letter-spacing:0.05em; font-family:'Fira Code', monospace;">
        ${chapter.chapterTitle}
      </div>
    `;

    chapter.lessons.forEach(lesson => {
      const isCompleted = !!state.user?.progress?.[lesson.id];
      const isActive = activeLesson && activeLesson.id === lesson.id;
      
      playlistItemsHTML += `
        <div class="playlist-item ${isActive ? 'active' : ''}" data-lesson-id="${lesson.id}">
          <div class="lesson-check ${isCompleted ? 'completed' : ''}" data-action="toggle-complete" data-lesson-id="${lesson.id}">
            ${isCompleted ? '<i class="fa-solid fa-check" style="font-size: 0.65rem;"></i>' : ''}
          </div>
          <div class="playlist-item-info" data-action="play" data-lesson-id="${lesson.id}">
            <div class="playlist-item-title">${lesson.title}</div>
            <div class="playlist-item-time"><i class="fa-regular fa-clock"></i> ${lesson.duration}</div>
          </div>
        </div>
      `;
    });
  });

  const embedUrl = activeLesson ? GoogleDriveService.getEmbedUrl(activeLesson.driveId) : '';

  container.innerHTML = `
    <div class="player-container fade-in">
      <!-- Left Column: Video and Notes -->
      <div class="video-area">
        ${activeLesson ? `
          <div class="iframe-wrapper">
            <iframe src="${embedUrl}" allow="autoplay; encrypted-media" allowfullscreen sandbox="allow-scripts allow-same-origin allow-presentation"></iframe>
          </div>
          <div class="video-meta">
            <span style="font-size:0.75rem; text-transform:uppercase; color:var(--accent); font-weight:700; font-family:'Fira Code', monospace;">MODULE PLAYING // SYSTEM</span>
            <h2 style="font-size:1.5rem; margin-top:0.25rem; margin-bottom:0.5rem;">${activeLesson.title}</h2>
            <p style="color:var(--text-secondary); font-size:0.9rem;">Course: <strong>${course.title}</strong> &bull; Mentor: ${course.instructor}</p>
            
            <div class="video-tabs-headers">
              <span class="tab-header active" data-tab="about">Overview</span>
              ${course.pdfUrl ? `<span class="tab-header" data-tab="attachments"><i class="fa-solid fa-file-pdf"></i> Notes & Assignments</span>` : ''}
              <span class="tab-header" data-tab="support" style="color:var(--success);"><i class="fa-brands fa-whatsapp"></i> Chat Mentor</span>
            </div>
            
            <!-- About Tab -->
            <div class="tab-pane active" id="tab-about">
              <p>${course.description}</p>
              <div style="margin-top:1.5rem; background:rgba(0,240,255,0.01); border:1px solid var(--border-glass); border-radius:var(--radius-md); padding:1rem; font-size:0.85rem;">
                <p><strong><i class="fa-solid fa-server" style="color:var(--accent);"></i> GDrive Link Parser:</strong> Video streaming relies on Google Drive. If video loads are blank, ensure your Google sharing is set to public viewer access and cookies are enabled.</p>
              </div>
            </div>

            <!-- Notes & Assignments Tab -->
            ${course.pdfUrl ? `
            <div class="tab-pane" id="tab-attachments">
              <h4 style="margin-bottom:0.75rem; font-size:1.05rem;"><i class="fa-solid fa-file-pdf" style="color:var(--cyber-pink);"></i> Course Notes & Assignments</h4>
              <p style="margin-bottom:1.5rem; font-size:0.85rem; color:var(--text-secondary);">The mentor has uploaded the following files and materials for this syllabus:</p>
              
              <div style="display:flex; flex-direction:column; gap:0.75rem;">
                <div style="display:flex; justify-content:space-between; align-items:center; background:rgba(255,255,255,0.01); border:1px solid var(--border-glass); padding:1rem; border-radius:var(--radius-md); transition: var(--transition-fast);">
                  <div style="display:flex; align-items:center; gap:0.75rem;">
                    <i class="fa-solid fa-file-pdf" style="color:var(--cyber-pink); font-size:1.5rem;"></i>
                    <div>
                      <div style="font-weight:600; font-size:0.95rem;">${course.pdfTitle || 'Syllabus_Notes_And_Assignments.pdf'}</div>
                      <div style="font-size:0.75rem; color:var(--text-muted);">PDF Document / Learning Material</div>
                    </div>
                  </div>
                  <a href="${course.pdfUrl}" target="_blank" class="btn btn-cyber btn-sm" style="padding:0.4rem 1rem; font-size:0.75rem;"><i class="fa-solid fa-arrow-up-right-from-square"></i> Open / Download</a>
                </div>
              </div>
            </div>
            ` : ''}

            <!-- Mentor Tab -->
            <div class="tab-pane" id="tab-support">
              <h4 style="margin-bottom:0.5rem; font-size:1.05rem; color:var(--success);"><i class="fa-brands fa-whatsapp"></i> Chat Support Enabled</h4>
              <p style="font-size:0.9rem; color:var(--text-secondary); margin-bottom:1.5rem; line-height:1.6;">
                As an enrolled student of <strong>${course.title}</strong>, you have access to direct doubt-clearing sessions. Click the link below to open a conversation with your mentor on WhatsApp:
              </p>
              <a href="https://wa.me/message/ACVCJ4COTHU4M1" target="_blank" class="btn btn-cyber" style="border-color: #25d366; color: #25d366; box-shadow: 0 0 10px rgba(37, 211, 102, 0.15);">
                <i class="fa-brands fa-whatsapp"></i> Open WhatsApp Conversation
              </a>
            </div>
          </div>
        ` : `
          <div class="dashboard-block" style="text-align:center; padding:5rem 2rem;">
            <i class="fa-solid fa-video-slash" style="font-size:3rem; color:var(--text-muted); margin-bottom:1rem;"></i>
            <h3>No modules uploaded</h3>
            <p style="color:var(--text-secondary);">This program syllabus doesn't contain any lesson files yet.</p>
          </div>
        `}
      </div>

      <!-- Right Column: Course Playlist Sidebar -->
      <div class="playlist-sidebar">
        <div class="playlist-header">
          <h3>Syllabus Checkpoints</h3>
          <p style="font-size:0.8rem; color:var(--text-muted); margin-top:0.25rem;">${course.title}</p>
        </div>
        <div class="playlist-items">
          ${playlistItemsHTML}
        </div>
      </div>
    </div>
  `;

  // Bind playlist click handlers
  container.querySelectorAll('.playlist-item').forEach(item => {
    const checkBtn = item.querySelector('[data-action="toggle-complete"]');
    checkBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const lessonId = checkBtn.getAttribute('data-lesson-id');
      if (state.user) {
        if (!state.user.progress) state.user.progress = {};
        state.user.progress[lessonId] = !state.user.progress[lessonId];
        saveState();
      }
      renderCoursePlayer(container, courseId);
    });

    const playArea = item.querySelector('[data-action="play"]');
    playArea.addEventListener('click', () => {
      const lessonId = playArea.getAttribute('data-lesson-id');
      localStorage.setItem(`active_lesson_${course.id}`, lessonId);
      renderCoursePlayer(container, courseId);
    });
  });

  // Bind video tab switching event listeners
  container.querySelectorAll('.tab-header').forEach(header => {
    header.addEventListener('click', () => {
      container.querySelectorAll('.tab-header').forEach(h => h.classList.remove('active'));
      header.classList.add('active');

      const targetTab = header.getAttribute('data-tab');
      container.querySelectorAll('.tab-pane').forEach(pane => pane.classList.remove('active'));
      container.querySelector(`#tab-${targetTab}`).classList.add('active');
    });
  });

}

// 4. Checkout Page
function renderCheckout(container, courseId) {
  if (!courseId) {
    window.location.hash = '#catalog';
    return;
  }

  const course = state.courses.find(c => c.id === courseId);
  if (!course) {
    container.innerHTML = `<div class="dashboard-block text-center">Course not found. <a href="#catalog">Back to Catalog</a></div>`;
    return;
  }

  if (state.user?.purchasedCourses?.includes(course.id)) {
    window.location.hash = `#course/${course.id}`;
    return;
  }

  // Generate dynamic UPI Payment QR Code
  const upiId = state.user?.settings?.upiId || 'aishwaryadorlestarz@oksbi';
  const upiPayload = `upi://pay?pa=${upiId}&pn=Ohros&am=${course.price}&cu=INR&tn=${encodeURIComponent(course.title)}`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(upiPayload)}`;

  container.innerHTML = `
    <div class="checkout-container fade-in">
      <!-- Left Column: Payment option forms -->
      <div>
        <h2 style="font-size:1.75rem; margin-bottom:1.5rem;"><i class="fa-solid fa-shield-halved" style="color:var(--accent);"></i> Checkpoint Payment Gateway</h2>
        
        <div class="payment-tab-buttons">
          <button class="payment-tab-btn active" data-target="pane-upi"><i class="fa-solid fa-qrcode"></i> UPI QR Scan</button>
          <button class="payment-tab-btn" data-target="pane-card"><i class="fa-solid fa-credit-card"></i> Card Gateway</button>
          <button class="payment-tab-btn" data-target="pane-razorpay"><i class="fa-solid fa-wallet"></i> Razorpay SDK</button>
        </div>

        <div style="margin-top:2rem;">
          <!-- UPI Payment Pane -->
          <div class="payment-form-pane active" id="pane-upi">
            <div class="upi-checkout-layout">
              <span style="font-size:0.75rem; font-weight:800; color:var(--cyber-pink); text-transform:uppercase; letter-spacing:0.1em;">SCAN USING ANY UPI APP</span>
              
              <!-- QR Code -->
              <div class="qr-code-box">
                <img src="${qrUrl}" alt="Scan to Pay" style="width:160px; height:160px;">
              </div>
              
              <div style="text-align:center;">
                <p style="font-size:0.9rem; font-weight:700;">Scan QR Code to pay <strong>₹${course.price.toLocaleString('en-IN')}</strong></p>
                <p style="font-size:0.75rem; color:var(--text-secondary); margin-top:0.25rem;">Auto-fills UPI Address & billing details</p>
              </div>

              <div style="width:100%; border-top:1px solid var(--border-glass); padding-top:1.5rem; display:flex; flex-direction:column; gap:0.75rem;">
                <label style="font-size:0.8rem; font-weight:700; color:var(--text-secondary); text-transform:uppercase;">Or Transfer Directly to UPI ID</label>
                <div class="copy-field-group">
                  <div class="copy-val" id="upi-val-display">${upiId}</div>
                  <button type="button" class="copy-btn" id="upi-copy-btn"><i class="fa-regular fa-copy"></i> Copy</button>
                </div>
                <div style="text-align:right; font-size:0.75rem; color:var(--success); display:none;" id="upi-copy-status">
                  <i class="fa-solid fa-circle-check"></i> UPI ID copied to clipboard
                </div>
              </div>

              <!-- Transaction submission -->
              <form id="upi-verification-form" style="width:100%; border-top:1px solid var(--border-glass); padding-top:1.5rem; display:flex; flex-direction:column; gap:1rem;">
                <div class="form-group">
                  <label style="font-size:0.80rem; font-weight:700; color:var(--text-secondary); text-transform:uppercase;">Enter UTR / Transaction Ref ID (12 digits)</label>
                  <input type="text" class="form-control tech-font" id="upi-utr-input" placeholder="e.g. 614022839401" maxlength="12" pattern="\\d{12}" required>
                </div>
                <button type="submit" class="btn btn-cyber" style="width:100%;" id="upi-submit-btn">
                  <i class="fa-solid fa-shield-halved"></i> Verify Transfer & Unlock
                </button>
              </form>
            </div>
          </div>

          <!-- Credit/Debit Card Pane -->
          <div class="payment-form-pane" id="pane-card">
            <!-- 3D Card Preview -->
            <div class="card-preview-container">
              <div class="credit-card-3d" id="credit-card-preview-widget">
                <div class="card-face card-front">
                  <div style="display:flex; justify-content:space-between; align-items:center;">
                    <div class="card-chip"></div>
                    <div class="card-brand" id="card-brand-display">VISA</div>
                  </div>
                  <div class="card-preview-number" id="card-number-display">•••• •••• •••• ••••</div>
                  <div class="card-preview-bottom">
                    <div>
                      <div class="card-label">Card Holder</div>
                      <div class="card-preview-name" id="card-name-display">YOUR NAME HERE</div>
                    </div>
                    <div style="text-align:right;">
                      <div class="card-label">Expires</div>
                      <div id="card-expiry-display">MM/YY</div>
                    </div>
                  </div>
                </div>
                <div class="card-face card-back">
                  <div class="card-black-bar"></div>
                  <div class="card-signature-bar" id="card-cvv-display">•••</div>
                  <div style="text-align:right; padding-right:1.5rem; margin-top:1rem; font-size:0.6rem; color:var(--text-muted);">
                    MAGNETIC STRIP SYLLABUS GATEWAY
                  </div>
                </div>
              </div>
            </div>

            <!-- Card Form -->
            <form id="card-payment-form" style="display:flex; flex-direction:column; gap:1.25rem;">
              <div class="form-group">
                <label style="font-size:0.9rem; font-weight:600; color:var(--text-secondary);">Cardholder Name</label>
                <input type="text" class="form-control" id="card-holder-name" placeholder="John Doe" required>
              </div>

              <div class="form-group">
                <label style="font-size:0.9rem; font-weight:600; color:var(--text-secondary);">Card Number</label>
                <input type="text" class="form-control" id="card-number" placeholder="4111 2222 3333 4444" maxlength="19" required>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label style="font-size:0.9rem; font-weight:600; color:var(--text-secondary);">Expiration Date</label>
                  <input type="text" class="form-control" id="card-expiry" placeholder="MM/YY" maxlength="5" required>
                </div>
                <div class="form-group">
                  <label style="font-size:0.9rem; font-weight:600; color:var(--text-secondary);">CVV Code</label>
                  <input type="password" class="form-control" id="card-cvv" placeholder="123" maxlength="3" required>
                </div>
              </div>

              <button type="submit" class="btn btn-primary" style="margin-top:1rem; width:100%;" id="card-submit-btn">
                <i class="fa-solid fa-lock"></i> Pay Securely ₹${course.price.toLocaleString('en-IN')}
              </button>
            </form>
          </div>

          <!-- Razorpay Pane -->
          <div class="payment-form-pane" id="pane-razorpay">
            <div class="razorpay-simulation-box">
              <div class="razorpay-logo-sim">
                <i class="fa-solid fa-wallet" style="color: #3399cc; font-size: 2rem;"></i>
                <span style="font-weight: 800; font-size: 1.5rem; color: #3399cc;">Razorpay</span>
              </div>
              <span class="razorpay-badge">${state.user?.settings?.razorpayKeyId ? 'Live API Key Connected' : 'Simulated Gateway Sandbox'}</span>
              <p style="color:var(--text-secondary); font-size:0.9rem; margin-bottom:2rem; line-height:1.6;">
                Redirects to Razorpay checkout wrapper. ${state.user?.settings?.razorpayKeyId ? 'Initializing live SDK script.' : 'Spawns sandbox test modal.'}
              </p>
              
              <button class="btn btn-primary" style="background:#3399cc; width:100%; border:none; box-shadow: 0 4px 15px rgba(51, 153, 204, 0.4);" id="razorpay-trigger-btn">
                <i class="fa-solid fa-arrow-up-right-from-square"></i> Pay via Razorpay (₹${course.price.toLocaleString('en-IN')})
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Right Column: Summary Box -->
      <div>
        <div class="purchase-box fade-in" style="background-color: var(--bg-secondary); border: 1px solid var(--border-glass);">
          <h3 style="margin-bottom:1.5rem; text-align:left; border-bottom:1px solid var(--border-glass); padding-bottom:1rem;">Receipt Outline</h3>
          
          <div style="display:flex; gap:1rem; align-items:center; text-align:left; margin-bottom:1.5rem;">
            <img src="${course.thumbnail}" alt="" style="width:80px; height:50px; object-fit:cover; border-radius:var(--radius-sm);" onerror="this.src='https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=600&q=80'">
            <div>
              <h4 style="font-size:0.95rem; font-weight:700;">${course.title}</h4>
              <p style="font-size:0.8rem; color:var(--text-muted);">Syllabus Modules + Live Mentor</p>
            </div>
          </div>

          <div style="display:flex; justify-content:space-between; margin-bottom:0.75rem; font-size:0.9rem; color:var(--text-secondary);">
            <span>Reference Price:</span>
            <span style="text-decoration:line-through;">₹${(course.originalPrice || course.price * 2).toLocaleString('en-IN')}</span>
          </div>
          <div style="display:flex; justify-content:space-between; margin-bottom:1.5rem; font-size:0.9rem; color:var(--text-secondary);">
            <span>Discount:</span>
            <span style="color:var(--success);">-50% OFF</span>
          </div>
          <div style="display:flex; justify-content:space-between; border-top:1px solid var(--border-glass); padding-top:1rem; margin-bottom:2rem;">
            <strong style="font-size:1.15rem;">Total Paid:</strong>
            <strong style="font-size:1.15rem; color:var(--accent);">₹${course.price.toLocaleString('en-IN')}</strong>
          </div>

          <div style="text-align:left; font-size:0.8rem; color:var(--text-secondary); background:rgba(255,255,255,0.01); border:1px solid var(--border-glass); border-radius:var(--radius-sm); padding:0.75rem;">
            <p><i class="fa-solid fa-circle-check" style="color:var(--success);"></i> Live GDrive media streaming</p>
            <p style="margin-top:0.25rem;"><i class="fa-solid fa-circle-check" style="color:var(--success);"></i> WhatsApp doubt clearing channel</p>
            <p style="margin-top:0.25rem;"><i class="fa-solid fa-circle-check" style="color:var(--success);"></i> Academic Course Certification</p>
          </div>
        </div>
      </div>
    </div>
  `;

  // Bind Tab Click events
  container.querySelectorAll('.payment-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      container.querySelectorAll('.payment-tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const targetPane = btn.getAttribute('data-target');
      container.querySelectorAll('.payment-form-pane').forEach(p => p.classList.remove('active'));
      container.querySelector(`#${targetPane}`).classList.add('active');
    });
  });

  // Bind UPI Payment Copier
  const upiCopyBtn = container.querySelector('#upi-copy-btn');
  const upiCopyStatus = container.querySelector('#upi-copy-status');
  upiCopyBtn.addEventListener('click', () => {
    navigator.clipboard.writeText(upiId).then(() => {
      if (upiCopyStatus) {
        upiCopyStatus.style.display = 'block';
        setTimeout(() => { upiCopyStatus.style.display = 'none'; }, 2500);
      }
    });
  });

  // Handle UPI Verification Form Submit
  const upiForm = container.querySelector('#upi-verification-form');
  const upiSubmitBtn = container.querySelector('#upi-submit-btn');
  upiForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const utr = container.querySelector('#upi-utr-input').value.trim();
    
    if (!/^\d{12}$/.test(utr)) {
      alert('Error: Please enter a valid 12-digit numeric UTR/Ref ID.');
      return;
    }

    upiSubmitBtn.disabled = true;
    upiSubmitBtn.innerHTML = `<i class="fa-solid fa-circle-notch fa-spin"></i> Verifying Ledger...`;

    setTimeout(() => {
      processPaymentSuccess(course, `UPI (Ref: ${utr})`);
    }, 2000);
  });

  // Bind Card Form Real-Time updates
  const widget = container.querySelector('#credit-card-preview-widget');
  const nameInput = container.querySelector('#card-holder-name');
  const numberInput = container.querySelector('#card-number');
  const expiryInput = container.querySelector('#card-expiry');
  const cvvInput = container.querySelector('#card-cvv');

  const nameDisplay = container.querySelector('#card-name-display');
  const numberDisplay = container.querySelector('#card-number-display');
  const expiryDisplay = container.querySelector('#card-expiry-display');
  const cvvDisplay = container.querySelector('#card-cvv-display');
  const brandDisplay = container.querySelector('#card-brand-display');

  nameInput.addEventListener('input', (e) => {
    nameDisplay.innerText = e.target.value.toUpperCase() || 'YOUR NAME HERE';
  });

  numberInput.addEventListener('input', (e) => {
    let value = e.target.value.replace(/\D/g, '');
    if (value.startsWith('4')) brandDisplay.innerText = 'VISA';
    else if (value.startsWith('5')) brandDisplay.innerText = 'MASTERCARD';
    else if (value.startsWith('3')) brandDisplay.innerText = 'AMEX';
    else brandDisplay.innerText = 'CARD';

    let formatted = value.match(/.{1,4}/g);
    if (formatted) {
      numberInput.value = formatted.join(' ');
      numberDisplay.innerText = formatted.join(' ');
    } else {
      numberInput.value = '';
      numberDisplay.innerText = '•••• •••• •••• ••••';
    }
  });

  expiryInput.addEventListener('input', (e) => {
    let value = e.target.value.replace(/\D/g, '');
    if (value.length > 2) {
      expiryInput.value = value.substring(0, 2) + '/' + value.substring(2, 4);
    } else {
      expiryInput.value = value;
    }
    expiryDisplay.innerText = expiryInput.value || 'MM/YY';
  });

  cvvInput.addEventListener('focus', () => { widget.classList.add('flipped'); });
  cvvInput.addEventListener('blur', () => { widget.classList.remove('flipped'); });
  cvvInput.addEventListener('input', (e) => {
    let value = e.target.value.replace(/\D/g, '');
    cvvInput.value = value;
    cvvDisplay.innerText = '•'.repeat(value.length) || '•••';
  });

  const cardForm = container.querySelector('#card-payment-form');
  cardForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const submitBtn = container.querySelector('#card-submit-btn');
    submitBtn.disabled = true;
    submitBtn.innerHTML = `<i class="fa-solid fa-circle-notch fa-spin"></i> Processing...`;

    setTimeout(() => {
      processPaymentSuccess(course, 'Card Gateway');
    }, 2000);
  });

  // Handle Razorpay Click (Real vs Mock integration depending on settings)
  const rzpBtn = container.querySelector('#razorpay-trigger-btn');
  rzpBtn.addEventListener('click', () => {
    const rzpKey = state.user?.settings?.razorpayKeyId;
    if (rzpKey) {
      const rzpOptions = {
        key: rzpKey,
        amount: course.price * 100, // in Paise
        currency: "INR",
        name: "Ohros Education",
        description: `Enroll: ${course.title}`,
        handler: function (response) {
          processPaymentSuccess(course, `Razorpay (ID: ${response.razorpay_payment_id})`);
        },
        prefill: {
          name: state.user?.name || '',
          email: state.user?.email || ''
        },
        theme: { color: "#8b5cf6" }
      };
      
      try {
        const rzp = new window.Razorpay(rzpOptions);
        rzp.open();
      } catch (err) {
        alert('Razorpay Checkout failed to initialize: ' + err.message + '\nPlease check that your Key ID is correct.');
      }
    } else {
      openRazorpaySimModal(course);
    }
  });
}

// Payment Checkout Success Processor
function processPaymentSuccess(course, method) {
  const txnId = 'TXN_' + Math.floor(1000000 + Math.random() * 9000000);
  
  if (state.user) {
    if (!state.user.purchasedCourses) state.user.purchasedCourses = [];
    if (!state.user.transactions) state.user.transactions = [];
    
    state.user.purchasedCourses.push(course.id);
    state.user.transactions.unshift({
      id: txnId,
      courseId: course.id,
      courseTitle: course.title,
      amount: course.price,
      date: new Date().toISOString(),
      status: 'success',
      method: method
    });

    saveState();

    // Log this purchase in the Admin Master Registry
    appendEnrollment(state.user.name, state.user.email, course.id, course.title, course.price, method);
  }
  
  // Update WhatsApp bubble visibility
  updateWhatsAppVisibility();

  alert(`Payment Confirmed!\n${course.title} has been added to your dashboard.`);
  window.location.hash = '#dashboard';
}

// Simulated Razorpay Modal Controls
function openRazorpaySimModal(course) {
  const overlay = document.getElementById('razorpay-sim-overlay');
  document.getElementById('razorpay-sim-desc').innerText = `Enroll: ${course.title}`;
  document.getElementById('razorpay-sim-amt-val').innerText = `₹${course.price.toLocaleString('en-IN')}`;

  overlay.classList.add('open');

  const successBtn = document.getElementById('razorpay-sim-success-btn');
  const failBtn = document.getElementById('razorpay-sim-fail-btn');
  const closeBtn = document.getElementById('close-razorpay-sim');

  const handleSuccess = () => {
    overlay.classList.remove('open');
    cleanup();
    processPaymentSuccess(course, 'Razorpay (Sim)');
  };

  const handleFailure = () => {
    overlay.classList.remove('open');
    cleanup();
    alert('Payment Cancelled or Rejected.');
  };

  const cleanup = () => {
    successBtn.removeEventListener('click', handleSuccess);
    failBtn.removeEventListener('click', handleFailure);
    closeBtn.removeEventListener('click', handleFailure);
  };

  successBtn.addEventListener('click', handleSuccess);
  failBtn.addEventListener('click', handleFailure);
  closeBtn.addEventListener('click', handleFailure);
}

// 5. Admin / Instructor Panel View
function renderAdmin(container) {
  const studentEnrollments = loadEnrollments();
  const totalEarnings = studentEnrollments.reduce((acc, txn) => acc + txn.amount, 0);

  // Enrollments breakdown counts
  let mktCount = 0;
  let peCount = 0;
  let vcCount = 0;
  
  studentEnrollments.forEach(se => {
    if (se.courseId === 'ai-digital-marketing') mktCount++;
    else if (se.courseId === 'prompt-engineering') peCount++;
    else if (se.courseId === 'vibe-coding') vcCount++;
  });

  // Unique students count
  const uniqueEmails = new Set(studentEnrollments.map(se => se.email));
  const uniqueStudentsCount = uniqueEmails.size;

  let courseListRows = '';
  state.courses.forEach(course => {
    courseListRows += `
      <div style="display:flex; justify-content:space-between; align-items:center; background:rgba(255,255,255,0.02); border:1px solid var(--border-glass); padding:0.75rem 1rem; border-radius:var(--radius-sm); margin-bottom:0.75rem;">
        <div style="flex:1; overflow:hidden; padding-right:1rem;">
          <strong style="font-size:0.95rem; color:var(--text-primary); display:block; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${course.title}</strong>
          <div style="font-size:0.75rem; color:var(--text-secondary); margin-top:0.2rem;">Price: ₹${course.price.toLocaleString('en-IN')} &bull; Category: ${course.category}</div>
        </div>
        <div style="display:flex; gap:0.5rem;">
          <button class="btn btn-outline btn-sm edit-course-btn" data-course-id="${course.id}" style="color:var(--accent); border-color:var(--accent-glow);"><i class="fa-solid fa-pen-to-square"></i> Edit</button>
          <button class="btn btn-outline btn-sm delete-course-btn" data-course-id="${course.id}" style="color:var(--error); border-color:rgba(255,59,48,0.2);"><i class="fa-solid fa-trash-can"></i></button>
        </div>
      </div>
    `;
  });

  let enrollmentsListRows = '';
  studentEnrollments.forEach(se => {
    const formattedDate = new Date(se.date).toLocaleDateString(undefined, {
      month: 'short', day: 'numeric', year: 'numeric'
    });
    enrollmentsListRows += `
      <div style="background:rgba(255,255,255,0.01); border-bottom:1px solid var(--border-glass); padding:0.75rem 0.5rem; font-size:0.85rem; display:flex; justify-content:space-between; align-items:center;">
        <div>
          <strong style="color:var(--text-primary); font-size:0.9rem;">${se.name}</strong> (${se.email})
          <div style="color:var(--accent); margin-top:0.15rem; font-size:0.8rem;">Enrolled: <strong>${se.courseTitle}</strong></div>
          <div style="color:var(--text-muted); font-size:0.75rem; margin-top:0.1rem;">Date: ${formattedDate} &bull; Method: ${se.method}</div>
        </div>
        <div style="text-align:right;">
          <strong style="color:var(--success); font-family:'Fira Code';">₹${se.amount.toLocaleString('en-IN')}</strong>
        </div>
      </div>
    `;
  });

  // Render Admin Screen
  container.innerHTML = `
    <div class="admin-header fade-in">
      <div>
        <h2 style="font-size:2rem;"><i class="fa-solid fa-sliders" style="color:var(--accent);"></i> Admin Center // OHROS</h2>
        <p style="color:var(--text-secondary);">Add, edit, or remove courses. Monitor global registrations and revenue ledgers.</p>
      </div>
      <div style="background:rgba(0, 240, 255, 0.04); border:1px solid var(--border-glass); padding:0.75rem 1.25rem; border-radius:var(--radius-md); text-align:right;">
        <span style="font-size:0.75rem; color:var(--text-secondary); text-transform:uppercase; font-weight:800; letter-spacing:0.05em;">Total Student Revenue</span>
        <h3 style="font-size:1.75rem; color:var(--accent); text-shadow:0 0 10px var(--accent-glow);">₹${totalEarnings.toLocaleString('en-IN')}</h3>
      </div>
    </div>

    <!-- Admin Roster Statistics Cards -->
    <div class="dashboard-stats fade-in">
      <div class="stat-card">
        <span class="stat-label">Unique Students</span>
        <span class="stat-value">${uniqueStudentsCount}</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">Total Enrollments</span>
        <span class="stat-value">${studentEnrollments.length}</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">Syllabus Counts</span>
        <div style="font-size:0.75rem; color:var(--text-secondary); margin-top:0.25rem; display:flex; flex-direction:column; gap:0.15rem;">
          <div>Marketing: <strong style="color:var(--accent); font-family:'Fira Code';">${mktCount}</strong></div>
          <div>Prompt Eng: <strong style="color:var(--accent); font-family:'Fira Code';">${peCount}</strong></div>
          <div>Vibe Coding: <strong style="color:var(--accent); font-family:'Fira Code';">${vcCount}</strong></div>
        </div>
      </div>
    </div>

    <div class="admin-grid fade-in">
      <!-- Left Column: Syllabus Creator / Editor Form -->
      <div class="admin-form-box">
        <h3 id="admin-form-header" style="margin-bottom:1.5rem; border-bottom:1px solid var(--border-glass); padding-bottom:0.75rem;"><i class="fa-solid fa-folder-plus"></i> Launch New Course</h3>
        
        <form id="create-course-form" style="display:flex; flex-direction:column; gap:1.25rem;">
          <div class="form-group">
            <label style="font-size:0.85rem; font-weight:700; color:var(--text-secondary);">Course Title</label>
            <input type="text" class="form-control" id="course-title" placeholder="e.g. AI-Powered Graphic Synthesis" required>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label style="font-size:0.85rem; font-weight:700; color:var(--text-secondary);">Price (₹ INR)</label>
              <input type="number" class="form-control" id="course-price" placeholder="1999" required>
            </div>
            <div class="form-group">
              <label style="font-size:0.85rem; font-weight:700; color:var(--text-secondary);">Instructor Name</label>
              <input type="text" class="form-control" id="course-instructor" value="Aishwarya Dorle" required>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label style="font-size:0.85rem; font-weight:700; color:var(--text-secondary);">Category</label>
              <select class="form-control" id="course-category">
                <option value="Development">Development</option>
                <option value="Design">Design</option>
                <option value="Marketing">Marketing</option>
                <option value="AI & Data">AI & Data</option>
              </select>
            </div>
            <div class="form-group">
              <label style="font-size:0.85rem; font-weight:700; color:var(--text-secondary);">Difficulty Level</label>
              <select class="form-control" id="course-difficulty">
                <option value="All Levels">All Levels</option>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label style="font-size:0.85rem; font-weight:700; color:var(--text-secondary);">Thumbnail URL</label>
            <input type="url" class="form-control" id="course-thumbnail" placeholder="https://images.unsplash.com/..." value="https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=600&q=80">
          </div>

          <div class="form-group">
            <label style="font-size:0.85rem; font-weight:700; color:var(--text-secondary);">Google Meet Session Link (Optional)</label>
            <input type="url" class="form-control tech-font" id="course-meet-link" placeholder="https://meet.google.com/xxx-xxxx-xxx">
          </div>

          <div class="form-row">
            <div class="form-group">
              <label style="font-size:0.85rem; font-weight:700; color:var(--text-secondary);">PDF Notes / Assignment URL (Optional)</label>
              <input type="url" class="form-control tech-font" id="course-pdf-url" placeholder="https://drive.google.com/file/d/...">
            </div>
            <div class="form-group">
              <label style="font-size:0.85rem; font-weight:700; color:var(--text-secondary);">PDF Notes / Assignment Name (Optional)</label>
              <input type="text" class="form-control" id="course-pdf-title" placeholder="e.g. Course Syllabus & Notes">
            </div>
          </div>

          <div class="form-group">
            <label style="font-size:0.85rem; font-weight:700; color:var(--text-secondary);">Overview Description</label>
            <textarea class="form-control" id="course-desc" rows="3" placeholder="Provide a detailed outline of the program features..." required></textarea>
          </div>

          <!-- Interactive Syllabus Builder -->
          <div class="admin-lesson-builder">
            <label style="font-size:0.85rem; font-weight:800; color:var(--accent);">Syllabus Playlist Compiler</label>
            <p style="font-size:0.75rem; color:var(--text-muted); margin-bottom:0.5rem;">Input Google Drive links or direct File IDs.</p>
            
            <div class="lesson-list-builder-items" id="lesson-builder-list">
              <p style="text-align:center; font-size:0.8rem; color:var(--text-muted); padding:1rem 0;" id="empty-lessons-builder-msg">No lessons compiles.</p>
            </div>

            <div class="admin-lesson-input-row">
              <input type="text" class="form-control btn-sm" id="builder-lesson-title" placeholder="Lesson Name (e.g. 1.1 Intro)">
              <input type="text" class="form-control btn-sm" id="builder-lesson-gdrive" placeholder="GDrive Link or ID">
              <button type="button" class="btn btn-cyber btn-sm" id="builder-add-lesson-btn" style="padding:0.6rem;"><i class="fa-solid fa-plus"></i></button>
            </div>
          </div>

          <div style="display:flex; gap:1rem; margin-top:1rem;">
            <button type="button" class="btn btn-secondary" id="cancel-edit-btn" style="display:none; flex:1;">Cancel</button>
            <button type="submit" class="btn btn-primary" id="submit-course-btn" style="flex:2;"><i class="fa-solid fa-circle-plus"></i> Launch Course</button>
          </div>
        </form>
      </div>

      <!-- Right Column: Configurations & Students Log -->
      <div style="display:flex; flex-direction:column; gap:2rem;">
        
        <!-- Global System Configurations -->
        <div class="dashboard-block" style="margin-bottom:0;">
          <h3><i class="fa-solid fa-gears" style="color:var(--accent);"></i> Global Config</h3>
          <form id="global-settings-form" style="display:flex; flex-direction:column; gap:1.25rem; margin-top:1rem;">
            
            <div class="form-group">
              <label style="font-size:0.85rem; font-weight:700; color:var(--text-secondary);">Google Meet Live Room</label>
              <input type="url" class="form-control tech-font" id="settings-meet-link" value="${state.user?.settings?.googleMeetLink || ''}" placeholder="https://meet.google.com/abc-defg-hij" required>
            </div>

            <div class="form-group">
              <label style="font-size:0.85rem; font-weight:700; color:var(--text-secondary);">Razorpay API Key ID</label>
              <input type="text" class="form-control tech-font" id="settings-rzp-key" value="${state.user?.settings?.razorpayKeyId || ''}" placeholder="e.g. rzp_test_XXXXX">
              <span style="font-size:0.7rem; color:var(--text-muted);">Leave empty to run in simulated payment mode.</span>
            </div>

            <div class="form-group">
              <label style="font-size:0.85rem; font-weight:700; color:var(--text-secondary);">UPI Destination Address</label>
              <input type="text" class="form-control tech-font" id="settings-upi-id" value="${state.user?.settings?.upiId || 'aishwaryadorlestarz@oksbi'}" placeholder="aishwaryadorlestarz@oksbi" required>
            </div>

            <button type="submit" class="btn btn-cyber btn-sm" style="width:100%;">Save Global Config</button>
          </form>
        </div>

        <!-- Student Enrollments Registry -->
        <div class="dashboard-block" style="margin-bottom:0;">
          <h3><i class="fa-solid fa-users" style="color:var(--accent);"></i> Student Registry</h3>
          <div style="margin-top:1rem; max-height:350px; overflow-y:auto; padding-right:0.5rem; display:flex; flex-direction:column; gap:0.75rem;">
            ${enrollmentsListRows}
          </div>
        </div>

        <!-- Catalog List -->
        <div class="dashboard-block" style="margin-bottom:0;">
          <h3><i class="fa-solid fa-list-check" style="color:var(--accent);"></i> Catalog Tracks</h3>
          <div style="margin-top:1rem;">
            ${courseListRows}
          </div>
        </div>
      </div>
    </div>
  `;

  // UI elements for Syllabus Builder
  const lessonListContainer = container.querySelector('#lesson-builder-list');
  const emptyLessonsMsg = container.querySelector('#empty-lessons-builder-msg');
  
  const lessonTitleInput = container.querySelector('#builder-lesson-title');
  const lessonGdriveInput = container.querySelector('#builder-lesson-gdrive');
  const addLessonBtn = container.querySelector('#builder-add-lesson-btn');

  // Load editor buffer if editing is triggered
  if (editingCourseId) {
    const editingCourse = state.courses.find(c => c.id === editingCourseId);
    if (editingCourse) {
      container.querySelector('#course-title').value = editingCourse.title;
      container.querySelector('#course-price').value = editingCourse.price;
      container.querySelector('#course-instructor').value = editingCourse.instructor;
      container.querySelector('#course-category').value = editingCourse.category;
      container.querySelector('#course-difficulty').value = editingCourse.difficulty;
      container.querySelector('#course-thumbnail').value = editingCourse.thumbnail;
      container.querySelector('#course-meet-link').value = editingCourse.googleMeetLink || '';
      container.querySelector('#course-pdf-url').value = editingCourse.pdfUrl || '';
      container.querySelector('#course-pdf-title').value = editingCourse.pdfTitle || '';
      container.querySelector('#course-desc').value = editingCourse.description;
      
      container.querySelector('#admin-form-header').innerHTML = `<i class="fa-solid fa-pen-to-square"></i> Edit Course: ${editingCourse.title}`;
      container.querySelector('#submit-course-btn').innerHTML = `<i class="fa-solid fa-floppy-disk"></i> Save Course Updates`;
      container.querySelector('#cancel-edit-btn').style.display = 'block';
    }
  }

  // Update Syllabus GUI
  const updateBuilderLessonsUI = () => {
    if (!lessonListContainer || !emptyLessonsMsg) return;
    
    if (builderLessons.length === 0) {
      emptyLessonsMsg.style.display = 'block';
      lessonListContainer.querySelectorAll('.lesson-builder-item').forEach(el => el.remove());
    } else {
      emptyLessonsMsg.style.display = 'none';
      lessonListContainer.querySelectorAll('.lesson-builder-item').forEach(el => el.remove());
      
      builderLessons.forEach((lesson, index) => {
        const item = document.createElement('div');
        item.className = 'lesson-builder-item';
        item.innerHTML = `
          <span>${index + 1}. ${lesson.title}</span>
          <span style="color:var(--accent); font-family:'Fira Code'; font-size:0.75rem;">${lesson.driveId.substring(0, 10)}...</span>
          <button type="button" class="btn btn-sm" data-delete-idx="${index}" style="padding:0.1rem 0.4rem; color:var(--error); background:transparent; border:none;"><i class="fa-solid fa-xmark"></i></button>
        `;
        
        item.querySelector('[data-delete-idx]').addEventListener('click', () => {
          builderLessons.splice(index, 1);
          updateBuilderLessonsUI();
        });

        lessonListContainer.appendChild(item);
      });
    }
  };

  updateBuilderLessonsUI();

  // Add Lesson to buffer list
  addLessonBtn.addEventListener('click', () => {
    const title = lessonTitleInput.value.trim();
    const rawGdrive = lessonGdriveInput.value.trim();
    
    if (!title || !rawGdrive) {
      alert('Please fill in both fields.');
      return;
    }

    const driveId = GoogleDriveService.extractDriveId(rawGdrive);
    if (!driveId) {
      alert('Invalid Google Drive sharing format.');
      return;
    }

    builderLessons.push({
      id: 'ls-' + Math.floor(Math.random() * 1000000),
      title: title,
      driveId: driveId,
      duration: generateSyllabusDuration(driveId)
    });

    lessonTitleInput.value = '';
    lessonGdriveInput.value = '';
    updateBuilderLessonsUI();
  });

  // Handle Course Form Submit (Add vs Edit)
  const form = container.querySelector('#create-course-form');
  form.addEventListener('submit', (e) => {
    e.preventDefault();

    // Auto-add current lesson inputs if the user forgot to click the '+' button
    const lessonTitleInput = container.querySelector('#builder-lesson-title');
    const lessonGdriveInput = container.querySelector('#builder-lesson-gdrive');
    if (lessonTitleInput && lessonGdriveInput) {
      const title = lessonTitleInput.value.trim();
      const rawGdrive = lessonGdriveInput.value.trim();
      if (title && rawGdrive) {
        const driveId = GoogleDriveService.extractDriveId(rawGdrive);
        if (driveId) {
          builderLessons.push({
            id: 'ls-' + Math.floor(Math.random() * 1000000),
            title: title,
            driveId: driveId,
            duration: generateSyllabusDuration(driveId)
          });
          lessonTitleInput.value = '';
          lessonGdriveInput.value = '';
        }
      }
    }

    if (builderLessons.length === 0) {
      alert('Please compile at least one lesson into the playlist syllabus.');
      return;
    }

    const titleVal = container.querySelector('#course-title').value.trim();
    const priceVal = parseInt(container.querySelector('#course-price').value);
    const instructorVal = container.querySelector('#course-instructor').value.trim();
    const categoryVal = container.querySelector('#course-category').value;
    const difficultyVal = container.querySelector('#course-difficulty').value;
    const thumbnailVal = container.querySelector('#course-thumbnail').value.trim();
    const meetLinkVal = container.querySelector('#course-meet-link').value.trim();
    const pdfUrlVal = container.querySelector('#course-pdf-url').value.trim();
    const pdfTitleVal = container.querySelector('#course-pdf-title').value.trim();
    const descVal = container.querySelector('#course-desc').value.trim();

    if (editingCourseId) {
      // Perform Update
      const index = state.courses.findIndex(c => c.id === editingCourseId);
      if (index !== -1) {
        state.courses[index] = {
          ...state.courses[index],
          title: titleVal,
          price: priceVal,
          originalPrice: priceVal * 2,
          instructor: instructorVal,
          category: categoryVal,
          difficulty: difficultyVal,
          thumbnail: thumbnailVal,
          googleMeetLink: meetLinkVal,
          pdfUrl: pdfUrlVal,
          pdfTitle: pdfTitleVal,
          description: descVal,
          syllabus: [
            {
              chapterTitle: "Syllabus Playlist",
              lessons: [...builderLessons]
            }
          ]
        };
        saveState();
        alert(`Successfully saved changes for course: ${titleVal}`);
      }
      
      // Reset Editor variables
      editingCourseId = null;
      builderLessons = [];
    } else {
      // Perform Insert/Create
      const newCourse = {
        id: 'course-' + Date.now(),
        title: titleVal,
        price: priceVal,
        originalPrice: priceVal * 2,
        instructor: instructorVal,
        category: categoryVal,
        difficulty: difficultyVal,
        thumbnail: thumbnailVal,
        googleMeetLink: meetLinkVal,
        pdfUrl: pdfUrlVal,
        pdfTitle: pdfTitleVal,
        description: descVal,
        badge: 'New',
        rating: 5.0,
        reviews: 1,
        syllabus: [
          {
            chapterTitle: "Syllabus Playlist",
            lessons: [...builderLessons]
          }
        ]
      };

      state.courses.push(newCourse);
      saveState();
      alert(`Successfully launched course: ${titleVal}`);
      builderLessons = [];
    }

    // Refresh page
    renderAdmin(container);
  });

  // Cancel edit mode button
  const cancelBtn = container.querySelector('#cancel-edit-btn');
  cancelBtn.addEventListener('click', () => {
    editingCourseId = null;
    builderLessons = [];
    renderAdmin(container);
  });

  // Bind Course Deletes
  container.querySelectorAll('.delete-course-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const courseId = btn.getAttribute('data-course-id');
      const course = state.courses.find(c => c.id === courseId);
      if (confirm(`Are you sure you want to delete the course "${course.title}"?`)) {
        state.courses = state.courses.filter(c => c.id !== courseId);
        saveState();
        
        if (editingCourseId === courseId) {
          editingCourseId = null;
          builderLessons = [];
        }
        
        renderAdmin(container);
      }
    });
  });

  // Bind Course Edit trigger
  container.querySelectorAll('.edit-course-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const courseId = btn.getAttribute('data-course-id');
      const course = state.courses.find(c => c.id === courseId);
      
      editingCourseId = courseId;
      builderLessons = [];
      
      if (course.syllabus && course.syllabus.length > 0) {
        course.syllabus[0].lessons.forEach(l => {
          builderLessons.push({ ...l });
        });
      }

      renderAdmin(container);
      if (form) form.scrollIntoView({ behavior: 'smooth' });
    });
  });

  // Bind Global Settings Form Submit
  const settingsForm = container.querySelector('#global-settings-form');
  settingsForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    if (state.user) {
      state.user.settings.googleMeetLink = container.querySelector('#settings-meet-link').value.trim();
      state.user.settings.razorpayKeyId = container.querySelector('#settings-rzp-key').value.trim();
      state.user.settings.upiId = container.querySelector('#settings-upi-id').value.trim();
      
      saveState();
      alert('Global configurations saved successfully.');
    }
    
    renderAdmin(container);
  });
}

// Global Login Form Handler Initialization
function setupLoginSystem() {
  const loginForm = document.getElementById('login-form');
  const errorContainer = document.getElementById('login-error-container');
  const errorText = document.getElementById('login-error-text');
  const closeLogin = document.getElementById('close-login-modal');

  if (closeLogin) {
    closeLogin.addEventListener('click', closeLoginModal);
  }

  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      
      const email = document.getElementById('login-email').value.trim();
      const password = document.getElementById('login-password').value.trim();

      // Clear previous error
      if (errorContainer) errorContainer.style.display = 'none';

      // 1. Admin Auth Check
      if (email === 'ohrosmmc@gmail.com') {
        if (password === 'Admin123') {
          // Set Admin State
          state.user = {
            isLoggedIn: true,
            role: "admin",
            name: "Aishwarya Dorle",
            email: "ohrosmmc@gmail.com",
            settings: state.user.settings || {
              googleMeetLink: "https://meet.google.com/abc-defg-hij",
              razorpayKeyId: "",
              upiId: "aishwaryadorlestarz@oksbi"
            }
          };
          saveState();
          closeLoginModal();
          alert('Admin Sign-in Approved. Decryption Complete.');
          
          // Redirect
          window.location.hash = '#admin';
          router();
        } else {
          // Admin wrong password
          if (errorContainer && errorText) {
            errorText.innerText = 'Access Denied: Invalid signature for administrator account.';
            errorContainer.style.display = 'flex';
          }
        }
      }
      
      // 2. Default Student Check
      else if (email === 'student@ohros.com') {
        if (password === 'student') {
          state.user = {
            isLoggedIn: true,
            role: "student",
            name: "Aishu Dev",
            email: "student@ohros.com",
            purchasedCourses: ["prompt-engineering"],
            progress: { "pe-1-1": true },
            transactions: [
              {
                id: "TXN_9918231",
                courseId: "prompt-engineering",
                courseTitle: "Prompt Engineering with Certification",
                amount: 1499,
                date: "2026-05-20T14:45:00Z",
                status: "success",
                method: "Razorpay"
              }
            ],
            settings: state.user.settings || {
              googleMeetLink: "https://meet.google.com/abc-defg-hij",
              razorpayKeyId: "",
              upiId: "aishwaryadorlestarz@oksbi"
            }
          };
          saveState();
          closeLoginModal();
          alert('Welcome back, Aishu Dev.');
          
          window.location.hash = '#dashboard';
          router();
        } else {
          if (errorContainer && errorText) {
            errorText.innerText = 'Access Denied: Invalid password for student@ohros.com';
            errorContainer.style.display = 'flex';
          }
        }
      }
      
      // 3. Auto-Register New Student for testing
      else {
        state.user = {
          isLoggedIn: true,
          role: "student",
          name: email.split('@')[0].toUpperCase(),
          email: email,
          purchasedCourses: [],
          progress: {},
          transactions: [],
          settings: state.user.settings || {
            googleMeetLink: "https://meet.google.com/abc-defg-hij",
            razorpayKeyId: "",
            upiId: "aishwaryadorlestarz@oksbi"
          }
        };
        saveState();
        closeLoginModal();
        alert(`Account registered successfully!\nLogged in as ${state.user.name}.`);
        
        window.location.hash = '#catalog';
        router();
      }
    });
  }
}

// Global Event Listeners & Initialize
window.addEventListener('hashchange', router);

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
      const target = link.getAttribute('data-route');
      window.location.hash = `#${target}`;
    });
  });

  const logo = document.getElementById('nav-logo');
  if (logo) {
    logo.addEventListener('click', () => {
      window.location.hash = '#catalog';
    });
  }

  initStore();
  setupLoginSystem();
  router();
});

// About Us Page Renderer
function renderAbout(container) {
  container.innerHTML = `
    <section class="hero fade-in">
      <h1>About <span class="gradient-text">OHROS</span> Multimedia</h1>
      <p>Pioneering the intersection of artificial intelligence, high-fidelity digital media, and academic technology education.</p>
    </section>

    <section class="catalog-section fade-in">
      <div class="dashboard-block" style="padding: 2.5rem; margin-bottom: 3rem; display: flex; gap: 2.5rem; align-items: center; flex-wrap: wrap;">
        <!-- Left: Founder photo -->
        <div style="flex: 0 0 240px; text-align: center;">
          <img src="./founder.jpg" alt="Aishwarya Dorle" style="width: 220px; height: 220px; border-radius: var(--radius-lg); object-fit: cover; border: 2px solid var(--accent); box-shadow: 0 0 20px var(--accent-glow);">
          <div style="margin-top: 1rem; font-weight: 700; font-size: 1rem; color: #fff;">Aishwarya Dorle</div>
          <div style="font-size: 0.8rem; color: var(--cyber-pink); font-family: 'Fira Code', monospace; margin-top: 0.25rem;">Director & Founder</div>
        </div>

        <!-- Right: Biography content -->
        <div style="flex: 1; min-width: 280px;">
          <h3 style="font-size: 1.5rem; margin-bottom: 1rem; color: var(--accent);"><i class="fa-solid fa-building-columns"></i> Agency & Academy Biography</h3>
          <p style="color: var(--text-secondary); line-height: 1.8; font-size: 0.95rem; margin-bottom: 1.5rem;">
            Ohros Multimedia Company (Ohros MMC), founded by Aishwarya Dorle, is a premier creative operations house and high-tech educational academy based in Pune, Maharashtra. We bridge the gap between traditional media production and next-generation autonomous AI capabilities.
          </p>
          <p style="color: var(--text-secondary); line-height: 1.8; font-size: 0.95rem;">
            Our academic division is dedicated to equipping professionals, students, and businesses with practical, job-ready technology skills. Through structured, video-based playlists hosted securely on Google Drive and direct mentoring, we empower learners to master advanced tools like LLMs, autonomous marketing agents, and vibe coding architectures.
          </p>
        </div>
      </div>

      <div class="section-header">
        <h2>Distinctions & Official Accolades</h2>
        <span style="color: var(--cyber-pink); font-weight: 600; font-size: 0.9rem; font-family: 'Fira Code', monospace;">&bull; Verified Achievements</span>
      </div>

      <div class="awards-grid">
        <div class="award-card">
          <div class="award-icon"><i class="fa-solid fa-trophy"></i></div>
          <h3 class="award-title">Hindustan Pride Award</h3>
          <div class="award-subtitle">Excellence in AI Education</div>
          <p class="award-desc">Recognized at the state level for pioneering academic excellence and structured AI masterclasses in Maharashtra.</p>
        </div>

        <div class="award-card">
          <div class="award-icon"><i class="fa-solid fa-award"></i></div>
          <h3 class="award-title">Udyog Uttkarsha Award</h3>
          <div class="award-subtitle">Satara Chapter Recognition</div>
          <p class="award-desc">Honored for driving localized technological literacy, business enablement, and community skill empowerment.</p>
        </div>

        <div class="award-card">
          <div class="award-icon"><i class="fa-solid fa-newspaper"></i></div>
          <h3 class="award-title">Sakal Newspaper Feature</h3>
          <div class="award-subtitle">Press & Media Coverage</div>
          <p class="award-desc">Profiled and interviewed by Sakal Newspaper for our revolutionary and accessible digital learning curriculum models.</p>
        </div>

        <div class="award-card">
          <div class="award-icon"><i class="fa-solid fa-people-group"></i></div>
          <h3 class="award-title">Saturday Club Global Trust</h3>
          <div class="award-subtitle">Entrepreneurial Trust</div>
          <p class="award-desc">Recognized for cooperative contributions to industrial entrepreneurship and corporate technology transitions.</p>
        </div>

        <div class="award-card">
          <div class="award-icon"><i class="fa-solid fa-clapperboard"></i></div>
          <h3 class="award-title">Digital Film Winner</h3>
          <div class="award-subtitle">"Reincarnation" Film Awards</div>
          <p class="award-desc">Award-winning cinema and media production highlights, including recognized spots at PPVA and Saturday Club film screenings.</p>
        </div>
      </div>
    </section>
  `;
}

// Contact Us Page Renderer
function renderContact(container) {
  container.innerHTML = `
    <section class="hero fade-in">
      <h1>Contact <span class="gradient-text">OHROS</span> Support</h1>
      <p>Have inquiries about our creative agency operations or course syllabuses? Connect with our team directly.</p>
    </section>

    <section class="catalog-section fade-in">
      <div class="contact-container">
        <!-- Left: Contact Information -->
        <div class="contact-info-box">
          <h3 style="margin-bottom: 2rem; border-bottom: 1px solid var(--border-glass); padding-bottom: 0.75rem;"><i class="fa-solid fa-address-book" style="color:var(--accent);"></i> Office Registry</h3>

          <div class="contact-info-item">
            <div class="contact-info-icon"><i class="fa-solid fa-location-dot"></i></div>
            <div class="contact-info-text">
              <h4>Headquarters</h4>
              <p>Ohros Multimedia Company (Ohros MMC)<br>Karve Nagar, Pune, Maharashtra, India<br>Pin Code: 411052</p>
            </div>
          </div>

          <div class="contact-info-item">
            <div class="contact-info-icon"><i class="fa-solid fa-phone"></i></div>
            <div class="contact-info-text">
              <h4>Direct Hotlines</h4>
              <p>+91 9022404300<br>+91 7350002073</p>
            </div>
          </div>

          <div class="contact-info-item">
            <div class="contact-info-icon"><i class="fa-solid fa-envelope"></i></div>
            <div class="contact-info-text">
              <h4>Inquiries & Support</h4>
              <p>service@ohrosmmc.com<br>info@ohrosmmc.com</p>
            </div>
          </div>

          <!-- Simulated Map Placeholder -->
          <div class="contact-map-sim">
            <i class="fa-solid fa-map-location-dot" style="font-size: 2.5rem; color: var(--accent);"></i>
            <div>Pune Karve Nagar Hub Map Connected</div>
            <span style="font-size: 0.7rem; color: var(--text-muted); font-family: 'Fira Code', monospace;">Lat: 18.4908° N, Lon: 73.8214° E</span>
          </div>
        </div>

        <!-- Right: Inquiry Form -->
        <div class="admin-form-box">
          <h3 style="margin-bottom: 1.5rem; border-bottom: 1px solid var(--border-glass); padding-bottom: 0.75rem;"><i class="fa-solid fa-paper-plane" style="color:var(--accent);"></i> Transmission Channel</h3>
          
          <form id="contact-inquiry-form" style="display:flex; flex-direction:column; gap:1.25rem;">
            <div class="form-group">
              <label style="font-size:0.85rem; font-weight:700; color:var(--text-secondary);">Your Full Name</label>
              <input type="text" class="form-control" id="contact-name" placeholder="John Doe" required>
            </div>

            <div class="form-group">
              <label style="font-size:0.85rem; font-weight:700; color:var(--text-secondary);">Your Email Address</label>
              <input type="email" class="form-control tech-font" id="contact-email" placeholder="name@domain.com" required>
            </div>

            <div class="form-group">
              <label style="font-size:0.85rem; font-weight:700; color:var(--text-secondary);">Inquiry Subject</label>
              <select class="form-control" id="contact-subject">
                <option value="agency">Agency Creative Operations (Consultancy/SEO/Marketing)</option>
                <option value="academy">Academy Syllabus Access & Doubt Clearing</option>
                <option value="billing">Payment Ledger / Verification Support</option>
                <option value="other">General Technical Support</option>
              </select>
            </div>

            <div class="form-group">
              <label style="font-size:0.85rem; font-weight:700; color:var(--text-secondary);">Detailed Message</label>
              <textarea class="form-control" id="contact-message" rows="5" placeholder="Specify your requirements or questions in detail..." required></textarea>
            </div>

            <button type="submit" class="btn btn-cyber" style="width:100%; margin-top:0.5rem;" id="contact-submit-btn">
              <i class="fa-solid fa-circle-nodes"></i> Transmit Message
            </button>
          </form>
        </div>
      </div>
    </section>
  `;

  // Bind inquiry submission
  const contactForm = container.querySelector('#contact-inquiry-form');
  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const submitBtn = container.querySelector('#contact-submit-btn');
      submitBtn.disabled = true;
      submitBtn.innerHTML = `<i class="fa-solid fa-circle-notch fa-spin"></i> Transmitting...`;

      setTimeout(() => {
        alert('Thank you for contacting Ohros MMC! Your transmission has been successfully routed. We will reach back within 24 hours.');
        contactForm.reset();
        submitBtn.disabled = false;
        submitBtn.innerHTML = `<i class="fa-solid fa-circle-nodes"></i> Transmit Message`;
      }, 1500);
    });
  }
}

// Dynamic stable duration generator based on video drive ID seed
function generateSyllabusDuration(seed) {
  if (!seed) return "15:00";
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  const totalSeconds = Math.abs(hash % 1200) + 900; // Between 15:00 and 35:00 minutes
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60);
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

// 📊 Supabase Dashboard Functions
import { supabase } from './supabase-init.js';
import { requireAuth, getUserProfile, logout } from './supabase-auth.js';

// ==================== LOAD DASHBOARD ====================
async function loadDashboard(user) {
  try {
    // Get user profile first (needed for all other queries)
    const profile = await getUserProfile(user.id);
    
    if (profile) {
      // Render static parts immediately
      updateUserInfo(profile);
      checkProfileCompletion(profile);

      // Run all independent data fetches in parallel instead of sequentially
      await Promise.all([
        loadApplications(user.id),
        calculateStats(user.id, profile),
        loadRecommendedJobs(user, profile),
        loadSavedJobs(user),
        analyzeResume(user.id, profile)
      ]);
    }

  } catch (error) {
    console.error('Dashboard load error:', error);
  }
}

// ==================== UPDATE USER INFO ====================
function updateUserInfo(profile) {
  // Update name in header
  const userNameElement = document.getElementById('user-name');
  if (userNameElement) {
    userNameElement.textContent = profile.full_name || 'Student';
  }

  // Update avatar - show photo or single initial (first name only)
  const userAvatarElement = document.getElementById('user-avatar');
  if (userAvatarElement) {
    if (profile.photo_url) {
      // Show profile picture
      userAvatarElement.style.backgroundImage = `url(${profile.photo_url})`;
      userAvatarElement.textContent = '';
    } else {
      // Show first name initial only
      const firstNameInitial = profile.full_name 
        ? profile.full_name.trim().charAt(0).toUpperCase()
        : 'U';
      userAvatarElement.style.backgroundImage = '';
      userAvatarElement.textContent = firstNameInitial;
    }
  }

  // Update profile photo (if element exists)
  const profilePhoto = document.querySelector('.profile-photo');
  if (profilePhoto && profile.photo_url) {
    profilePhoto.src = profile.photo_url;
  }

  // Update university
  const universityElement = document.querySelector('.university');
  if (universityElement) {
    universityElement.textContent = profile.university;
  }

  // Update student ID
  const studentIdElement = document.querySelector('.student-id');
  if (studentIdElement) {
    studentIdElement.textContent = profile.student_id;
  }

  // Update course/year
  const courseElement = document.querySelector('.course-year');
  if (courseElement && profile.course && profile.year) {
    courseElement.textContent = `${profile.course} - Year ${profile.year}`;
  }

  // Update skills
  const skillsContainer = document.querySelector('.skills-list');
  if (skillsContainer && profile.skills) {
    skillsContainer.innerHTML = profile.skills
      .map(skill => `<span class="skill-tag">${skill}</span>`)
      .join('');
  }
}

// ==================== LOAD APPLICATIONS ====================
async function loadApplications(userId) {
  try {
    const { data: applications, error } = await supabase
      .from('applications')
      .select(`
        *,
        jobs (
          title,
          company_name,
          location,
          type
        )
      `)
      .eq('user_id', userId)
      .order('applied_at', { ascending: false });

    if (error) {
      if (error.message && error.message.includes('network')) {
        throw new Error('Connection error. Please check your internet.');
      } else {
        throw error;
      }
    }

    // Update applications count
    const countElement = document.querySelector('.applications-count');
    if (countElement) {
      countElement.textContent = applications.length;
    }

    // Display applications list
    const applicationsContainer = document.querySelector('#applications-list');
    if (applicationsContainer) {
      if (applications.length > 0) {
        window._apps = [];
        applicationsContainer.innerHTML = applications
          .map((app, idx) => {
            const job = app.jobs || {};
            const title = job.title || 'Job';
            const company = job.company_name || '';
            const location = job.location || '';
            const type = job.type || '';
            const date = new Date(app.applied_at).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
            const status = app.status || 'pending';

            window._apps.push({ title, company, location, type, date, status });

            return `
              <div style="padding:0.9rem 0;border-bottom:1px solid #f0f0f0;display:flex;align-items:center;gap:0.75rem;">
                <div style="flex:1;min-width:0;">
                  <div style="font-weight:700;font-size:0.95rem;color:#1a202c;margin-bottom:0.15rem;">${title}</div>
                  <div style="font-size:0.8rem;color:#64748b;">${[company, location, type].filter(Boolean).join(' · ')}</div>
                </div>
                <div style="display:flex;align-items:center;gap:0.5rem;flex-shrink:0;">
                  <small style="color:#94a3b8;font-size:0.72rem;">${date}</small>
                  <span class="status-badge status-${status}">${status}</span>
                  <button onclick="openAppModal(${idx})" style="background:#f0fce0;color:#3d7a00;border:1px solid #c8f135;border-radius:6px;padding:0.3rem 0.65rem;font-size:0.78rem;font-weight:600;cursor:pointer;font-family:inherit;white-space:nowrap;transition:background 0.15s;">View →</button>
                </div>
              </div>`;
          })
          .join('');
      } else {
        applicationsContainer.innerHTML = `
          <div class="empty-state">
            <div class="empty-icon">
              <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="#94a3b8">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8z"/>
                <circle cx="12" cy="12" r="5" fill="#c8f135"/>
                <circle cx="12" cy="12" r="2" fill="#1a1a1a"/>
              </svg>
            </div>
            <p style="font-size:1rem;margin-bottom:0.375rem;font-weight:600;color:#1a202c;">No applications submitted yet</p>
            <p style="margin-bottom:1.25rem;color:#64748b;font-size:0.875rem;">Start applying to internships that match your profile</p>
            <a href="companies.html" class="btn-primary" style="font-size:0.9375rem;padding:0.75rem 1.5rem;">Browse Opportunities</a>
          </div>`;
      }
    }

  } catch (error) {
    console.error('Load applications error:', error);
  }
}

// ==================== CALCULATE STATS ====================
async function calculateStats(userId, profile) {
  try {
    // Profile Completion
    const fields = [
      profile.full_name,
      profile.student_id,
      profile.contact,
      profile.university,
      profile.course,
      profile.year,
      (profile.skills && profile.skills.length > 0),
      profile.interests,
      profile.resume_url
    ];

    const filledFields = fields.filter(field => {
      if (typeof field === 'boolean') return field;
      if (typeof field === 'number') return field > 0;
      if (typeof field === 'string') return field.trim() !== '';
      return false;
    }).length;
    
    const percentage = Math.round((filledFields / fields.length) * 100);

    // Applications Count
    const { data: applications } = await supabase
      .from('applications')
      .select('id')
      .eq('user_id', userId);
    
    const appsCount = applications ? applications.length : 0;

    // Saved Jobs Count from database
    const { count: savedCount } = await supabase
      .from('saved_jobs')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId);

    // If no database saved jobs, check localStorage (for sample data)
    const finalSavedCount = (savedCount && savedCount > 0) 
      ? savedCount 
      : JSON.parse(localStorage.getItem('savedJobs') || '[]').length;

    // Resume Status
    const resumeStatus = profile.resume_url ? '✓ Uploaded' : '✗ Missing';

    // Update UI
    const statProfile = document.getElementById('stat-profile');
    const statApps = document.getElementById('stat-apps');
    const statSaved = document.getElementById('stat-saved');
    const statResume = document.getElementById('stat-resume');

    if (statProfile) statProfile.textContent = `${percentage}%`;
    if (statApps) statApps.textContent = appsCount;
    if (statSaved) statSaved.textContent = finalSavedCount;
    if (statResume) statResume.textContent = resumeStatus;

    // Update quick stats in welcome card
    const quickStatApps = document.getElementById('quick-stat-apps');
    const quickStatProfile = document.getElementById('quick-stat-profile');
    const quickStatSaved = document.getElementById('quick-stat-saved');
    
    if (quickStatApps) quickStatApps.textContent = appsCount;
    if (quickStatProfile) quickStatProfile.textContent = `${percentage}%`;
    if (quickStatSaved) quickStatSaved.textContent = finalSavedCount;

  } catch (error) {
    console.error('Calculate stats error:', error);
  }
}

// ==================== LOAD RECOMMENDED JOBS ====================
async function loadRecommendedJobs(user, profile) {
  try {
    const container = document.getElementById('recommended-jobs');
    if (!container) return;

    // Run jobs query and saved jobs query in parallel
    const [jobsResult, savedJobsResult] = await Promise.all([
      supabase
        .from('jobs')
        .select('*, companies(name, logo, industry)')
        .eq('status', 'active')
        .limit(3),
      supabase
        .from('saved_jobs')
        .select('job_id')
        .eq('user_id', user.id)
    ]);

    const jobs = jobsResult.data;
    const error = jobsResult.error;

    if (error) {
      console.error('Query error:', error);
      throw error;
    }

    if (!jobs || jobs.length === 0) {
      container.innerHTML = '<div class="empty-state-compact"><p>No personalized recommendations yet. Complete your profile for better matches!</p></div>';
      return;
    }

    const savedJobsData = savedJobsResult.data;
    
    const savedJobIds = savedJobsData ? savedJobsData.map(s => s.job_id) : [];

    container.innerHTML = jobs.map(job => {
      const isSaved = savedJobIds.includes(job.id);
      // Use company_name from jobs table if companies join fails
      const companyName = job.companies?.name || job.company_name || 'Unknown Company';
      return `
        <div class="job-card" data-job-id="${job.id}">
          <div class="job-header">
            <div>
              <div class="job-title">${job.title}</div>
              <div class="job-company">${companyName}</div>
            </div>
            <span class="job-badge">${job.type || 'Internship'}</span>
          </div>
          <div class="job-meta">
            <span>📍 ${job.location || 'Toledo City'}</span>
            ${job.salary_range ? `<span>💰 ${job.salary_range}</span>` : ''}
          </div>
          <div class="job-actions">
            <button class="btn-apply" onclick="applyToJob('${job.id}')">Apply Now</button>
            <button class="btn-save ${isSaved ? 'saved' : ''}" onclick="toggleSaveJob('${job.id}')">
              ${isSaved ? '🔖 Saved' : '🔖 Save'}
            </button>
          </div>
        </div>
      `;
    }).join('');

  } catch (error) {
    console.error('Load recommended jobs error:', error);
    const container = document.getElementById('recommended-jobs');
    if (container) {
      container.innerHTML = '<div class="empty-state-compact" style="background: #fee2e2; border: 1px solid #fca5a5;"><p style="color: #991b1b;">Unable to load recommendations. Please try again later.</p></div>';
    }
  }
}

// ==================== LOAD SAVED JOBS ====================
async function loadSavedJobs(user) {
  try {
    console.log('📚 Loading saved jobs...');
    const container = document.getElementById('saved-jobs-list');
    if (!container) {
      console.warn('⚠️ saved-jobs-list container not found');
      return;
    }

    console.log('👤 User ID:', user.id);

    // Fetch saved jobs from database with job details
    const { data: savedJobs, error } = await supabase
      .from('saved_jobs')
      .select(`
        job_id,
        saved_at,
        jobs (
          id,
          title,
          company_name,
          companies (
            name
          )
        )
      `)
      .eq('user_id', user.id)
      .order('saved_at', { ascending: false });

    console.log('📊 Saved jobs query result:', { count: savedJobs?.length, error });

    if (error) {
      if (error.message.includes('relation') || error.message.includes('does not exist')) {
        console.error('❌ Database table missing!');
        container.innerHTML = `
          <div class="empty-state-compact" style="background: #fef3c7; border: 1px solid #fbbf24;">
            <p style="color: #92400e; margin-bottom: 0.5rem; font-weight: 600; display:flex; align-items:center; gap:0.4rem;"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/></svg>Database Not Set Up</p>
            <p style="font-size: 0.875rem; color: #78350f; margin-bottom: 0.5rem;">Run the SQL script from <code>setup-saved-jobs.sql</code> in your Supabase dashboard.</p>
            <a href="https://supabase.com/dashboard" target="_blank" style="display: inline-block; padding: 0.5rem 1rem; background: #f59e0b; color: white; text-decoration: none; border-radius: 6px; font-size: 0.875rem;">Open Supabase Dashboard</a>
          </div>
        `;
        return;
      }
      throw error;
    }

    if (!savedJobs || savedJobs.length === 0) {
      console.log('📭 No saved jobs found in database');
      
      // Check localStorage for sample data saves
      const localSavedJobs = JSON.parse(localStorage.getItem('savedJobs') || '[]');
      if (localSavedJobs.length > 0) {
        container.innerHTML = `
          <div class="empty-state-compact" style="background: #fef3c7; border: 1px solid #fbbf24;">
            <p style="color: #92400e; margin-bottom: 0.5rem; font-weight: 600; display:flex; align-items:center; gap:0.4rem;"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6z"/></svg>${localSavedJobs.length} job(s) saved locally</p>
            <p style="font-size: 0.875rem; color: #78350f;">You're viewing sample data. Add real jobs to your database to see them here.</p>
          </div>
        `;
      } else {
        container.innerHTML = '<div class="empty-state-compact"><p>Bookmark jobs you\'re interested in to save them here</p></div>';
      }
      return;
    }

    console.log('✅ Rendering', savedJobs.length, 'saved jobs');
    container.innerHTML = savedJobs.map(({ jobs: job }) => {
      if (!job) return ''; // Skip if job was deleted
      const companyName = job.companies?.name || job.company_name || 'Unknown Company';
      return `
        <div class="saved-job-item" onclick="window.location.href='companies.html'">
          <div class="saved-job-title">${job.title}</div>
          <div class="saved-job-company">${companyName}</div>
        </div>
      `;
    }).join('');

  } catch (error) {
    console.error('❌ Load saved jobs error:', error);
    const container = document.getElementById('saved-jobs-list');
    if (container) {
      container.innerHTML = `
        <div class="empty-state-compact" style="background: #fee2e2; border: 1px solid #fca5a5;">
          <p style="color: #991b1b; margin-bottom: 0.5rem; display:flex; align-items:center; gap:0.4rem;"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/></svg>Error loading saved jobs</p>
          <p style="font-size: 0.875rem; color: #6b7280; margin-bottom: 0.5rem;">${error.message || 'Database error'}</p>
          <button onclick="localStorage.removeItem('savedJobs'); location.reload();" style="padding: 0.5rem 1rem; background: #ef4444; color: white; border: none; border-radius: 6px; cursor: pointer; font-size: 0.875rem;">Clear & Reload</button>
        </div>
      `;
    }
  }
}

// ==================== ANALYZE RESUME ====================
async function analyzeResume(userId, profile) {
  try {
    const container = document.getElementById('resume-scanner');
    if (!container) return;

    // If no resume uploaded, show basic prompt
    if (!profile.resume_url) {
      const warningIcon = '<svg width="16" height="16" viewBox="0 0 24 24" fill="#f39c12"><path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/></svg>';
      const docIcon = '<svg width="20" height="20" viewBox="0 0 24 24" fill="#64748b"><path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/></svg>';
      const bulbIcon = '<svg width="20" height="20" viewBox="0 0 24 24" fill="#64748b"><path d="M9 21c0 .55.45 1 1 1h4c.55 0 1-.45 1-1v-1H9v1zm3-19C8.14 2 5 5.14 5 9c0 2.38 1.19 4.47 3 5.74V17c0 .55.45 1 1 1h6c.55 0 1-.45 1-1v-2.26c1.81-1.27 3-3.36 3-5.74 0-3.86-3.14-7-7-7z"/></svg>';

      updateScannerUI(0, `${warningIcon} No Resume`, '0/5', [
        { icon: docIcon, text: 'Upload your resume to get a detailed ATS analysis' },
        { icon: bulbIcon, text: 'PDF format recommended for best compatibility' }
      ]);
      return;
    }

    // Fetch and analyze the actual resume file
    let resumeText = '';
    let resumeAnalysis = null;

    try {
      // Get resume file from Supabase Storage
      const resumePath = profile.resume_url.split('/').pop(); // Extract filename
      const { data: fileData, error: downloadError } = await supabase.storage
        .from('resumes')
        .download(`${userId}/${resumePath}`);

      if (downloadError) throw downloadError;

      // Parse PDF and extract text
      if (fileData && fileData.type === 'application/pdf') {
        resumeText = await extractTextFromPDF(fileData);
        resumeAnalysis = await performDeepAnalysis(resumeText, profile);
      } else {
        // For non-PDF files, do basic profile analysis
        resumeAnalysis = await performBasicAnalysis(profile);
      }

    } catch (fileError) {
      console.error('Resume file error:', fileError);
      // Fallback to basic analysis if file can't be read
      resumeAnalysis = await performBasicAnalysis(profile);
    }

    // Update UI with analysis results
    updateScannerUI(
      resumeAnalysis.overallScore,
      resumeAnalysis.atsStatus,
      resumeAnalysis.keywordMatch,
      resumeAnalysis.tips
    );

  } catch (error) {
    console.error('Resume analysis error:', error);
  }
}

// ==================== EXTRACT TEXT FROM PDF ====================
async function extractTextFromPDF(pdfFile) {
  try {
    const arrayBuffer = await pdfFile.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    
    let fullText = '';
    
    // Extract text from all pages
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      const pageText = textContent.items.map(item => item.str).join(' ');
      fullText += pageText + '\n';
    }
    
    return fullText;
  } catch (error) {
    console.error('PDF extraction error:', error);
    return '';
  }
}

// ==================== PERFORM DEEP ANALYSIS ====================
async function performDeepAnalysis(resumeText, profile) {
  const text = resumeText.toLowerCase();
  const words = resumeText.split(/\s+/).filter(w => w.length > 0);
  const wordCount = words.length;

  // 1. CHECK SECTIONS (Experience, Education, Skills)
  const hasSections = {
    experience: /experience|work history|employment/i.test(resumeText),
    education: /education|academic|degree|university|college/i.test(resumeText),
    skills: /skills|technical skills|proficiencies|competencies/i.test(resumeText),
    contact: /\b[\w\.-]+@[\w\.-]+\.\w+\b/.test(resumeText) // Email regex
  };
  
  const sectionsScore = Object.values(hasSections).filter(Boolean).length * 15;

  // 2. ACTION VERBS CHECK
  const actionVerbs = [
    'developed', 'managed', 'led', 'created', 'implemented', 'designed',
    'built', 'increased', 'improved', 'reduced', 'achieved', 'delivered',
    'coordinated', 'executed', 'launched', 'optimized', 'analyzed', 'established'
  ];
  const actionVerbCount = actionVerbs.filter(verb => text.includes(verb)).length;
  const actionVerbScore = Math.min(20, actionVerbCount * 3);

  // 3. QUANTIFIABLE RESULTS (numbers, percentages, metrics)
  const quantifiableRegex = /\d+%|\$\d+|\d+\s*(years|months|people|team|customers|users|increase|decrease)/gi;
  const quantifiables = resumeText.match(quantifiableRegex) || [];
  const quantifiableScore = Math.min(15, quantifiables.length * 3);

  // 4. WORD COUNT CHECK (ideal: 400-800 words)
  let wordCountScore = 0;
  if (wordCount >= 400 && wordCount <= 800) {
    wordCountScore = 20;
  } else if (wordCount >= 300 && wordCount <= 1000) {
    wordCountScore = 15;
  } else if (wordCount >= 200) {
    wordCountScore = 10;
  }

  // 5. CONTACT INFORMATION
  const hasEmail = /\b[\w\.-]+@[\w\.-]+\.\w+\b/.test(resumeText);
  const hasPhone = /\b\d{3}[-.]?\d{3}[-.]?\d{4}\b|\b\d{10}\b/.test(resumeText);
  const contactScore = (hasEmail ? 10 : 0) + (hasPhone ? 5 : 0);

  // 6. KEYWORD MATCHING WITH JOBS
  const { data: jobs } = await supabase
    .from('jobs')
    .select('title, requirements')
    .eq('status', 'active');

  const jobKeywords = new Set();
  if (jobs) {
    jobs.forEach(job => {
      if (job.requirements && Array.isArray(job.requirements)) {
        job.requirements.forEach(req => {
          const words = req.toLowerCase().split(/[\s,]+/);
          words.forEach(word => {
            if (word.length > 3) jobKeywords.add(word);
          });
        });
      }
    });
  }

  // Match keywords from resume with job requirements
  const matchedKeywords = Array.from(jobKeywords).filter(keyword => 
    text.includes(keyword)
  );
  const keywordScore = Math.min(15, matchedKeywords.length * 2);

  // CALCULATE OVERALL SCORE (out of 100)
  const overallScore = Math.min(100, 
    sectionsScore + actionVerbScore + quantifiableScore + 
    wordCountScore + contactScore + keywordScore
  );

  // ATS COMPATIBILITY
  const checkIcon = '<svg width="16" height="16" viewBox="0 0 24 24" fill="#2ecc71"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>';
  const warningIcon = '<svg width="16" height="16" viewBox="0 0 24 24" fill="#f39c12"><path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/></svg>';
  const errorIcon = '<svg width="16" height="16" viewBox="0 0 24 24" fill="#e74c3c"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>';
  
  let atsStatus = `${checkIcon} ATS-Ready`;
  let atsColor = '#2ecc71';
  
  if (!hasSections.experience || !hasSections.education) {
    atsStatus = `${warningIcon} Missing Sections`;
    atsColor = '#f39c12';
  } else if (overallScore >= 70) {
    atsStatus = `${checkIcon} ATS-Ready`;
    atsColor = '#2ecc71';
  } else if (overallScore >= 50) {
    atsStatus = `${warningIcon} Needs Improvement`;
    atsColor = '#f39c12';
  } else {
    atsStatus = `${errorIcon} Weak Resume`;
    atsColor = '#e74c3c';
  }

  // GENERATE SPECIFIC TIPS
  const tips = [];
  
  const iconBriefcase = '<svg width="20" height="20" viewBox="0 0 24 24" fill="#64748b"><path d="M20 6h-4V4c0-1.11-.89-2-2-2h-4c-1.11 0-2 .89-2 2v2H4c-1.11 0-1.99.89-1.99 2L2 19c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2zm-6 0h-4V4h4v2z"/></svg>';
  const iconEducation = '<svg width="20" height="20" viewBox="0 0 24 24" fill="#64748b"><path d="M5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82zM12 3L1 9l11 6 9-4.91V17h2V9L12 3z"/></svg>';
  const iconSkills = '<svg width="20" height="20" viewBox="0 0 24 24" fill="#64748b"><path d="M22.7 19l-9.1-9.1c.9-2.3.4-5-1.5-6.9-2-2-5-2.4-7.4-1.3L9 6 6 9 1.6 4.7C.4 7.1.9 10.1 2.9 12.1c1.9 1.9 4.6 2.4 6.9 1.5l9.1 9.1c.4.4 1 .4 1.4 0l2.3-2.3c.5-.4.5-1.1.1-1.4z"/></svg>';
  const iconEmail = '<svg width="20" height="20" viewBox="0 0 24 24" fill="#64748b"><path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/></svg>';
  const iconPhone = '<svg width="20" height="20" viewBox="0 0 24 24" fill="#64748b"><path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/></svg>';
  const iconBolt = '<svg width="20" height="20" viewBox="0 0 24 24" fill="#64748b"><path d="M7 2v11h3v9l7-12h-4l4-8z"/></svg>';
  const iconChart = '<svg width="20" height="20" viewBox="0 0 24 24" fill="#64748b"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z"/></svg>';
  const iconKey = '<svg width="20" height="20" viewBox="0 0 24 24" fill="#64748b"><path d="M12.65 10C11.83 7.67 9.61 6 7 6c-3.31 0-6 2.69-6 6s2.69 6 6 6c2.61 0 4.83-1.67 5.65-4H17v4h4v-4h2v-4H12.65zM7 14c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z"/></svg>';
  const iconEdit = '<svg width="20" height="20" viewBox="0 0 24 24" fill="#64748b"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>';
  const iconScissors = '<svg width="20" height="20" viewBox="0 0 24 24" fill="#64748b"><path d="M9.64 7.64c.23-.5.36-1.05.36-1.64 0-2.21-1.79-4-4-4S2 3.79 2 6s1.79 4 4 4c.59 0 1.14-.13 1.64-.36L10 12l-2.36 2.36C7.14 14.13 6.59 14 6 14c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4c0-.59-.13-1.14-.36-1.64L12 14l7 7h3v-1L9.64 7.64zM6 8c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm0 12c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm6-7.5c-.28 0-.5-.22-.5-.5s.22-.5.5-.5.5.22.5.5-.22.5-.5.5zM19 3l-6 6 2 2 7-7V3z"/></svg>';
  const iconCelebrate = '<svg width="20" height="20" viewBox="0 0 24 24" fill="#64748b"><path d="M2 20h2c.55 0 1-.45 1-1v-9c0-.55-.45-1-1-1H2v11zm19.83-7.12c.11-.25.17-.52.17-.8V11c0-1.1-.9-2-2-2h-5.5l.92-4.65c.05-.22.02-.46-.08-.66-.23-.45-.52-.86-.88-1.22L14 2 7.59 8.41C7.21 8.79 7 9.3 7 9.83v7.84C7 18.95 8.05 20 9.34 20h8.11c.7 0 1.36-.37 1.72-.97l2.66-6.15z"/></svg>';
  const iconRocket = '<svg width="20" height="20" viewBox="0 0 24 24" fill="#64748b"><path d="M9.19 6.35c-2.04 2.29-3.44 5.58-3.57 5.89L2 10.69l4.05-4.05c.47-.47 1.15-.68 1.81-.55l1.33.26zM11.17 17s3.74-1.55 5.89-3.7c5.4-5.4 4.5-9.62 4.21-10.57-.95-.3-5.17-1.19-10.57 4.21C8.55 9.09 7 12.83 7 12.83L11.17 17zm6.48-2.19c-2.29 2.04-5.58 3.44-5.89 3.57L13.31 22l4.05-4.05c.47-.47.68-1.15.55-1.81l-.26-1.33zM9 18c0 .83-.34 1.58-.88 2.12C6.94 21.3 2 22 2 22s.7-4.94 1.88-6.12C4.42 15.34 5.17 15 6 15c1.66 0 3 1.34 3 3zm4-9c0-1.1.9-2 2-2s2 .9 2 2-.9 2-2 2-2-.9-2-2z"/></svg>';
  const iconStrength = '<svg width="20" height="20" viewBox="0 0 24 24" fill="#64748b"><path d="M20.57 14.86L22 13.43 20.57 12 17 15.57 8.43 7 12 3.43 10.57 2 9.14 3.43 7.71 2 5.57 4.14 4.14 2.71 2.71 4.14l1.43 1.43L2 7.71l1.43 1.43L2 10.57 3.43 12 7 8.43 15.57 17 12 20.57 13.43 22l1.43-1.43L16.29 22l2.14-2.14 1.43 1.43 1.43-1.43-1.43-1.43L22 16.29z"/></svg>';
  
  if (!hasSections.experience) {
    tips.push({ icon: iconBriefcase, text: 'Add an "Experience" or "Work History" section' });
  }
  if (!hasSections.education) {
    tips.push({ icon: iconEducation, text: 'Include your "Education" section with degree details' });
  }
  if (!hasSections.skills) {
    tips.push({ icon: iconSkills, text: 'Add a "Skills" section to highlight your abilities' });
  }
  if (!hasEmail) {
    tips.push({ icon: iconEmail, text: 'Include your email address in contact information' });
  }
  if (!hasPhone && tips.length < 3) {
    tips.push({ icon: iconPhone, text: 'Add your phone number to contact details' });
  }
  if (actionVerbCount < 5) {
    tips.push({ icon: iconBolt, text: 'Use more action verbs: Developed, Managed, Led, etc.' });
  }
  if (quantifiables.length < 3) {
    tips.push({ icon: iconChart, text: 'Add quantifiable results: "Increased by 20%", "Managed team of 5"' });
  }
  if (matchedKeywords.length < 5) {
    const missingKeywords = Array.from(jobKeywords).slice(0, 3);
    if (missingKeywords.length > 0) {
      tips.push({ icon: iconKey, text: `Add keywords: ${missingKeywords.join(', ')}` });
    }
  }
  if (wordCount < 400) {
    tips.push({ icon: iconEdit, text: `Expand your resume (${wordCount} words, aim for 400-800)` });
  }
  if (wordCount > 1000) {
    tips.push({ icon: iconScissors, text: `Shorten your resume (${wordCount} words, keep under 800)` });
  }

  // If no issues found, add encouragement
  if (tips.length === 0) {
    tips.push({ icon: iconCelebrate, text: 'Excellent resume! ATS-friendly and well-structured' });
    tips.push({ icon: iconRocket, text: 'Keep it updated with your latest achievements' });
    tips.push({ icon: iconStrength, text: 'You\'re ready to apply to jobs confidently' });
  }

  return {
    overallScore,
    atsStatus,
    atsColor,
    keywordMatch: `${matchedKeywords.length}/${Math.min(10, jobKeywords.size)}`,
    tips: tips.slice(0, 4)
  };
}

// ==================== PERFORM BASIC ANALYSIS (FALLBACK) ====================
async function performBasicAnalysis(profile) {
  // Basic profile completion analysis
  const fields = [
    profile.full_name, profile.contact, profile.university,
    profile.course, profile.year,
    (profile.skills && profile.skills.length > 0)
  ];

  const completedFields = fields.filter(field => {
    if (typeof field === 'boolean') return field;
    if (typeof field === 'number') return field > 0;
    if (typeof field === 'string') return field.trim() !== '';
    return false;
  });

  const overallScore = Math.round((completedFields.length / fields.length) * 100);

  const tips = [];
  const iconTarget = '<svg width="20" height="20" viewBox="0 0 24 24" fill="#64748b"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 14c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4z"/></svg>';
  const iconPhone = '<svg width="20" height="20" viewBox="0 0 24 24" fill="#64748b"><path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/></svg>';
  const iconDoc = '<svg width="20" height="20" viewBox="0 0 24 24" fill="#64748b"><path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/></svg>';
  if (!profile.skills || profile.skills.length < 3) {
    tips.push({ icon: iconTarget, text: 'Add at least 3 skills to your profile' });
  }
  if (!profile.contact) {
    tips.push({ icon: iconPhone, text: 'Add contact information to your profile' });
  }
  if (!profile.resume_url) {
    tips.push({ icon: iconDoc, text: 'Upload your resume for detailed analysis' });
  }

  const warningIcon = '<svg width="16" height="16" viewBox="0 0 24 24" fill="#f39c12"><path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/></svg>';
  const sparkleIcon = '<svg width="20" height="20" viewBox="0 0 24 24" fill="#64748b"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zm4.24 16L12 15.45 7.77 18l1.12-4.81-3.73-3.23 4.92-.42L12 5l1.92 4.53 4.92.42-3.73 3.23L16.23 18z"/></svg>';

  return {
    overallScore,
    atsStatus: `${warningIcon} Upload Resume`,
    atsColor: '#f39c12',
    keywordMatch: '0/5',
    tips: tips.length > 0 ? tips : [
      { icon: sparkleIcon, text: 'Profile complete! Upload resume for ATS analysis' }
    ]
  };
}

// ==================== UPDATE SCANNER UI ====================
function updateScannerUI(score, atsStatus, keywordMatch, tips) {
  const scoreElement = document.getElementById('scanner-score');
  const atsElement = document.getElementById('scanner-ats');
  const matchElement = document.getElementById('scanner-match');
  const tipsContainer = document.getElementById('scanner-tips');
  const circleElement = document.getElementById('scanner-circle');
  const keywordProgress = document.getElementById('keyword-progress');

  // Update score text
  if (scoreElement) {
    scoreElement.textContent = `${score}%`;
    scoreElement.style.color = score >= 70 ? '#10b981' : score >= 50 ? '#f59e0b' : '#ef4444';
  }

  // Update circular progress
  if (circleElement) {
    const percentage = Math.min(100, Math.max(0, score));
    const color = score >= 70 ? '#10b981' : score >= 50 ? '#f59e0b' : '#ef4444';
    circleElement.style.background = `conic-gradient(${color} ${percentage}%, #e5e7eb ${percentage}%)`;
    circleElement.style.transform = 'rotate(0deg)';
    circleElement.style.transition = 'all 0.6s ease-in-out';
  }

  // Update ATS status
  if (atsElement) {
    atsElement.innerHTML = atsStatus;
    const color = score >= 70 ? '#10b981' : score >= 50 ? '#f59e0b' : '#ef4444';
    atsElement.style.color = color;
  }

  // Update keyword match
  if (matchElement) {
    matchElement.textContent = keywordMatch;
  }

  // Update keyword progress bar
  if (keywordProgress) {
    const match = keywordMatch.split('/');
    if (match.length === 2) {
      const current = parseInt(match[0]);
      const total = parseInt(match[1]);
      const percentage = total > 0 ? (current / total) * 100 : 0;
      keywordProgress.style.width = `${percentage}%`;
    }
  }

  // Update tips
  if (tipsContainer) {
    tipsContainer.innerHTML = tips.map(tip => `
      <div class="scanner-tip">
        <span class="tip-icon">${tip.icon}</span>
        <span class="tip-text">${tip.text}</span>
      </div>
    `).join('');
  }
}

// ==================== HANDLE LOGOUT ====================
function handleLogout() {
  logout().then(result => {
    if (result.success) {
      window.location.href = 'index.html';
    }
  });
}

// ==================== TOGGLE SAVE JOB ====================
window.toggleSaveJob = async function(jobId) {
  try {
    console.log('🔖 Attempting to save job:', jobId);
    
    // Validate UUID format (basic check)
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(jobId)) {
      console.error('❌ Invalid job ID format:', jobId);
      alert('Unable to save job: Invalid job ID format');
      return;
    }

    const user = await requireAuth();
    console.log('👤 User authenticated:', user.id);
    
    // Check if already saved
    const { data: existing, error: checkError } = await supabase
      .from('saved_jobs')
      .select('id')
      .eq('user_id', user.id)
      .eq('job_id', jobId)
      .maybeSingle();

    if (checkError) {
      console.error('❌ Error checking saved status:', checkError);
      if (checkError.message.includes('relation') || checkError.message.includes('does not exist')) {
        alert('Database table not set up!\n\nPlease run the SQL script from setup-saved-jobs.sql in your Supabase dashboard first.');
        return;
      }
      throw checkError;
    }

    if (existing) {
      // Remove from saved
      console.log('🗑️ Removing from saved jobs...');
      const { error } = await supabase
        .from('saved_jobs')
        .delete()
        .eq('user_id', user.id)
        .eq('job_id', jobId);
      
      if (error) throw error;
      console.log('✅ Job unsaved successfully');
    } else {
      // Add to saved
      console.log('➕ Adding to saved jobs...');
      const { error } = await supabase
        .from('saved_jobs')
        .insert({ user_id: user.id, job_id: jobId });
      
      if (error) throw error;
      console.log('✅ Job saved successfully');
    }

    // Reload both recommended and saved jobs
    console.log('🔄 Reloading dashboard sections...');
    const profile = await getUserProfile(user.id);
    await Promise.all([
      loadRecommendedJobs(user, profile),
      loadSavedJobs(user),
      calculateStats(user.id, profile)
    ]);
    console.log('✅ Dashboard updated');
  } catch (error) {
    console.error('❌ Toggle save job error:', error);
    alert(`Failed to save job: ${error.message}\n\nCheck console for details.`);
  }
};

// ==================== APPLY TO JOB ====================
window.applyToJob = function(jobId) {
  // Redirect to companies page with job highlighted
  window.location.href = `companies.html?job=${jobId}`;
};

// ==================== CHECK PROFILE COMPLETION ====================
function checkProfileCompletion(profile) {
  const fields = [
    { key: profile.full_name, label: 'Full name' },
    { key: profile.student_id, label: 'Student ID' },
    { key: profile.contact, label: 'Contact' },
    { key: profile.university, label: 'University' },
    { key: profile.course, label: 'Course' },
    { key: profile.year, label: 'Year level' },
    { key: (profile.skills && profile.skills.length > 0), label: 'Skills' },
    { key: profile.interests, label: 'Interests' },
    { key: profile.resume_url, label: 'Resume' },
  ];

  const filledFields = fields.filter(({ key }) => {
    if (typeof key === 'boolean') return key;
    if (typeof key === 'number') return key > 0;
    if (typeof key === 'string') return key.trim() !== '';
    return false;
  }).length;

  const percentage = Math.round((filledFields / fields.length) * 100);

  // Show alert if profile is less than 80% complete
  if (percentage < 80) {
    const alertElement = document.getElementById('profile-alert');
    const percentageElement = document.getElementById('profile-percentage');
    const progressBar = document.getElementById('profile-progress-bar');
    const missingContainer = document.getElementById('profile-missing-fields');

    if (alertElement && percentageElement) {
      percentageElement.textContent = percentage;
      alertElement.classList.add('show');
    }

    if (progressBar) {
      // Small delay so the CSS transition plays visibly
      requestAnimationFrame(() => {
        requestAnimationFrame(() => { progressBar.style.width = percentage + '%'; });
      });
    }

    if (missingContainer) {
      const missing = fields.filter(({ key }) => {
        if (typeof key === 'boolean') return !key;
        if (typeof key === 'number') return key <= 0;
        if (typeof key === 'string') return !key || !key.trim();
        return true;
      });
      missingContainer.innerHTML = missing.map(f =>
        `<span style="background:rgba(0,0,0,0.1);color:#1a1a1a;border-radius:999px;padding:0.15rem 0.6rem;font-size:0.72rem;font-weight:600;">+ ${f.label}</span>`
      ).join('');
    }
  }
}

// ==================== INITIALIZE ====================
document.addEventListener('DOMContentLoaded', async () => {
  try {
    const user = await requireAuth();
    const cp = await getUserProfile(user.id);
    if (cp && cp.role === 'employer') {
      window.location.href = 'employer-dashboard.html';
      return;
    }
    await loadDashboard(user);
    await loadStudentNotifications(user.id);

    // Setup logout button
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', handleLogout);
    }

    // Hide page loader
    setTimeout(() => {
      const loader = document.getElementById('page-loader');
      if (loader) loader.classList.add('hidden');
    }, 100);

  } catch (error) {
    console.error('Dashboard init error:', error);
    // Hide loader even on error
    const loader = document.getElementById('page-loader');
    if (loader) loader.classList.add('hidden');
    
    // Show user-friendly error
    const container = document.querySelector('.container');
    if (container && error.message) {
      if (error.message.includes('network') || error.message.includes('Failed to fetch')) {
        container.innerHTML = `
          <div style="text-align: center; padding: 4rem 2rem;">
            <h2 style="margin-bottom: 1rem; display:flex; justify-content:center; align-items:center; gap:0.45rem;"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/></svg>Connection Error</h2>
            <p style="color: #666; margin-bottom: 2rem;">Unable to load dashboard. Please check your internet connection.</p>
            <button onclick="window.location.reload()" style="padding: 0.75rem 2rem; background: #c8f135; border: none; border-radius: 8px; font-weight: 600; cursor: pointer;">Retry</button>
          </div>
        `;
      }
    }
  }
});

// ==================== STUDENT NOTIFICATIONS ====================
async function loadStudentNotifications(userId) {
  const { data } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(20);

  const list  = document.getElementById('notif-list');
  const badge = document.getElementById('notif-badge');
  if (!list || !badge) return;

  if (!data || data.length === 0) {
    list.innerHTML = '<p class="notif-empty-sm">No notifications yet</p>';
    badge.style.display = 'none';
    return;
  }

  const unread = data.filter(n => !n.is_read).length;
  if (unread > 0) {
    badge.textContent = unread > 9 ? '9+' : unread;
    badge.style.display = 'flex';
  } else {
    badge.style.display = 'none';
  }

  const getSvgIcon = (type) => {
    const svgs = {
      status_update: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M19 3h-4.18C14.4 1.84 13.3 1 12 1c-1.3 0-2.4.84-2.82 2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 0c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm2 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/></svg>',
      new_application: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/></svg>',
      general: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"/></svg>'
    };
    return svgs[type] || svgs.general;
  };

  list.innerHTML = data.map(n => {
    const time = notifTimeAgo(n.created_at);
    return `<div class="notif-item${n.is_read ? '' : ' unread'}" data-id="${n.id}" data-type="${n.type || 'general'}" data-title="${n.title || ''}" data-message="${n.message || ''}" data-time="${n.created_at || ''}" data-link="${n.link || ''}" style="cursor: pointer;">
      <div class="notif-icon-sm">${getSvgIcon(n.type)}</div>
      <div class="notif-content">
        <div class="notif-title-sm">${n.title}</div>
        <div class="notif-msg-sm">${n.message || ''}</div>
        <div class="notif-time-sm">${time}</div>
      </div>
      ${n.is_read ? '' : '<div class="notif-dot-sm"></div>'}
    </div>`;
  }).join('');

  list.querySelectorAll('.notif-item').forEach(item => {
    item.addEventListener('click', async () => {
      const notifId = item.dataset.id;
      const type = item.dataset.type;
      const title = item.dataset.title;
      const message = item.dataset.message;
      const time = item.dataset.time;
      const link = item.dataset.link;
      
      // Mark as read
      await supabase.from('notifications').update({ is_read: true }).eq('id', notifId);
      
      // Show modal with notification details
      showNotificationModal(type, title, message, time, link);
      
      // Refresh notifications to update UI
      await loadStudentNotifications(userId);
      
      // Close notification dropdown
      document.getElementById('notif-wrap')?.classList.remove('open');
    });
  });

  window._loadStudentNotifs = async () => await loadStudentNotifications(userId);
}

function notifTimeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1)  return 'Just now';
  if (mins < 60) return mins + 'm ago';
  const hrs = Math.floor(mins / 60);
  if (hrs < 24)  return hrs + 'h ago';
  return Math.floor(hrs / 24) + 'd ago';
}

// ==================== SHOW NOTIFICATION MODAL ====================
function showNotificationModal(type, title, message, time, link) {
  // Get SVG icon for notification type
  const getSvgIconLarge = (type) => {
    const svgs = {
      status_update: '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M19 3h-4.18C14.4 1.84 13.3 1 12 1c-1.3 0-2.4.84-2.82 2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 0c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm2 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/></svg>',
      new_application: '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/></svg>',
      general: '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"/></svg>'
    };
    return svgs[type] || svgs.general;
  };

  // Populate modal
  const iconEl = document.getElementById('notif-modal-icon');
  const titleEl = document.getElementById('notif-modal-title');
  const messageEl = document.getElementById('notif-modal-message');
  const timeEl = document.getElementById('notif-modal-time');

  if (iconEl) iconEl.innerHTML = getSvgIconLarge(type);
  if (titleEl) titleEl.textContent = title;
  if (messageEl) messageEl.textContent = message;
  if (timeEl) timeEl.textContent = notifTimeAgo(time);

  // Show modal
  const backdrop = document.getElementById('notif-modal-backdrop');
  if (backdrop) {
    backdrop.classList.add('show');
  }
}

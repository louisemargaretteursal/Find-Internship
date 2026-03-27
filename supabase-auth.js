// 🔐 Supabase Authentication Functions
import { supabase } from './supabase-init.js';

// ==================== SIGN UP ====================
export async function signUp(email, password, userData) {
  try {
    // 1. Create auth user
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: email,
      password: password,
      options: {
        data: {
          full_name: userData.fullName,
          student_id: userData.studentId,
          university: userData.university
        }
      }
    });

    if (authError) {
      // Better error messages
      if (authError.message.includes('rate limit')) {
        throw new Error('Too many signups. Please try again in a few minutes.');
      } else if (authError.message.includes('already registered')) {
        throw new Error('This email is already registered. Try signing in instead.');
      } else {
        throw authError;
      }
    }

    // 2. Create user profile in database
    const profileInsert = {
      id: authData.user.id,
      email: email,
      full_name: userData.fullName,
      role: userData.role || 'student',
      student_id: userData.studentId || null,
      university: userData.university || null,
      contact: userData.contact || null,
      course: userData.course || null,
      year: userData.year || null,
      skills: userData.skills || [],
      interests: userData.interests || '',
      company_name: userData.companyName || null,
      photo_url: `https://ui-avatars.com/api/?name=${encodeURIComponent(userData.fullName)}&background=c8f135&color=111118&bold=true&size=200`,
      created_at: new Date().toISOString()
    };

    const { error: profileError } = await supabase
      .from('users')
      .insert([profileInsert]);

    if (profileError) {
      if (profileError.message.includes('violates row-level security')) {
        throw new Error('Account setup issue. Please contact support.');
      } else {
        throw profileError;
      }
    }

    return { success: true, user: authData.user };

  } catch (error) {
    console.error('Signup error:', error);
    return { success: false, error: error.message };
  }
}

// ==================== LOG IN ====================
export async function login(email, password) {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email,
      password: password
    });

    if (error) {
      // Better error messages
      if (error.message.includes('Invalid login credentials')) {
        throw new Error('Incorrect email or password. Please try again.');
      } else if (error.message.includes('Email not confirmed')) {
        throw new Error('Please confirm your email address first.');
      } else if (error.message.includes('network')) {
        throw new Error('Connection error. Check your internet and try again.');
      } else {
        throw error;
      }
    }

    return { success: true, user: data.user };

  } catch (error) {
    console.error('Login error:', error);
    return { success: false, error: error.message };
  }
}

// ==================== LOG OUT ====================
export async function logout() {
  try {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    return { success: true };
  } catch (error) {
    console.error('Logout error:', error);
    return { success: false, error: error.message };
  }
}

// ==================== RESET PASSWORD ====================
export async function resetPassword(email) {
  try {
    const redirectUrl = new URL('reset-password.html', window.location.href).toString();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: redirectUrl
    });

    if (error) throw error;
    return { success: true, message: 'Password reset email sent!' };

  } catch (error) {
    console.error('Password reset error:', error);
    return { success: false, error: error.message };
  }
}

// ==================== CHECK REGISTERED EMAIL ====================
export async function isRegisteredEmail(email) {
  try {
    const { data, error } = await supabase.rpc('is_email_registered', {
      p_email: String(email || '').trim().toLowerCase()
    });

    if (error) throw error;
    return { success: true, registered: Boolean(data) };

  } catch (error) {
    console.error('Check registered email error:', error);
    return { success: false, error: error.message };
  }
}

// ==================== UPDATE PASSWORD ====================
export async function updatePassword(newPassword) {
  try {
    const { data, error } = await supabase.auth.updateUser({
      password: newPassword
    });

    if (error) throw error;
    return { success: true, user: data.user };

  } catch (error) {
    console.error('Update password error:', error);
    return { success: false, error: error.message };
  }
}

// ==================== GET CURRENT USER ====================
export async function getCurrentUser() {
  try {
    // Use getSession() first — it reads from local storage (no network round-trip)
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) return session.user;
    // Fallback to getUser() only if no local session
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) throw error;
    return user;
  } catch (error) {
    if (error.message && !error.message.includes('session')) {
      console.error('Get user error:', error);
    }
    return null;
  }
}

// ==================== GET USER PROFILE ====================
export async function getUserProfile(userId) {
  try {
    // Check sessionStorage cache first to avoid a DB round-trip on every page
    const cacheKey = `profile_${userId}`;
    const cached = sessionStorage.getItem(cacheKey);
    if (cached) {
      return JSON.parse(cached);
    }

    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) throw error;

    // Cache for this browser session (cleared on tab close)
    sessionStorage.setItem(cacheKey, JSON.stringify(data));
    return data;

  } catch (error) {
    console.error('Get profile error:', error);
    return null;
  }
}

// ==================== CHECK AUTH STATE ====================
export async function requireAuth() {
  const user = await getCurrentUser();
  if (!user) {
    window.location.href = 'login.html';
    throw new Error('Not authenticated');
  }
  return user;
}

// ==================== UPDATE USER PROFILE ====================
export async function updateUserProfile(userId, updates) {
  try {
    const { data, error } = await supabase
      .from('users')
      .update(updates)
      .eq('id', userId)
      .select()
      .single();

    if (error) throw error;

    // Clear profile cache so the next page load fetches fresh data
    sessionStorage.removeItem(`profile_${userId}`);
    // Update cache with fresh data immediately
    sessionStorage.setItem(`profile_${userId}`, JSON.stringify(data));

    return { success: true, data };

  } catch (error) {
    console.error('Update profile error:', error);
    return { success: false, error: error.message };
  }
}

// ==================== UPLOAD RESUME ====================
export async function uploadResume(userId, file) {
  try {
    // Create unique filename in user's folder
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}.${fileExt}`;
    const filePath = `${userId}/${fileName}`; // Store in user-specific folder

    // Upload file to Supabase Storage
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('resumes')
      .upload(filePath, file, {
        upsert: true // Allow replacing existing file
      });

    if (uploadError) throw uploadError;

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('resumes')
      .getPublicUrl(filePath);

    // Update user profile with resume URL
    const { error: updateError } = await supabase
      .from('users')
      .update({ resume_url: publicUrl })
      .eq('id', userId);

    if (updateError) throw updateError;

    return { success: true, url: publicUrl };

  } catch (error) {
    console.error('Resume upload error:', error);
    return { success: false, error: error.message };
  }
}

// ==================== DELETE RESUME ====================
export async function deleteResume(userId, resumeUrl) {
  try {
    if (!resumeUrl) {
      // Nothing in storage to remove; still clear DB value for safety.
      const { error: clearError } = await supabase
        .from('users')
        .update({ resume_url: null })
        .eq('id', userId);

      if (clearError) throw clearError;
      return { success: true };
    }

    const marker = '/resumes/';
    const markerIndex = resumeUrl.indexOf(marker);
    const filePath = markerIndex >= 0 ? decodeURIComponent(resumeUrl.slice(markerIndex + marker.length)) : null;

    if (filePath) {
      const { error: removeError } = await supabase.storage
        .from('resumes')
        .remove([filePath]);

      if (removeError && !String(removeError.message || '').toLowerCase().includes('not found')) {
        throw removeError;
      }
    }

    const { error: clearError } = await supabase
      .from('users')
      .update({ resume_url: null })
      .eq('id', userId);

    if (clearError) throw clearError;

    return { success: true };

  } catch (error) {
    console.error('Delete resume error:', error);
    return { success: false, error: error.message };
  }
}

// ==================== UPLOAD PROFILE PHOTO ====================
export async function uploadProfilePhoto(userId, file) {
  try {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}.${fileExt}`;
    const filePath = `${userId}/${fileName}`; // Store in user-specific folder

    // Upload file
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(filePath, file, {
        upsert: true // Allow replacing existing file
      });

    if (uploadError) throw uploadError;

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('avatars')
      .getPublicUrl(filePath);

    // Update user profile
    const { error: updateError } = await supabase
      .from('users')
      .update({ photo_url: publicUrl })
      .eq('id', userId);

    if (updateError) throw updateError;

    return { success: true, url: publicUrl };

  } catch (error) {
    console.error('Photo upload error:', error);
    return { success: false, error: error.message };
  }
}

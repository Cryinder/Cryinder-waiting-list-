// --- Google Sheets Integration Config ---
// To sync waitlist entries with a Google Sheet, deploy a Google Apps Script Web App
// and paste its execution URL here. If empty, the form will simulate registration.
const GOOGLE_SHEET_SCRIPT_URL = "";

// --- EmailJS Configuration ---
// EmailJS lets you send emails from plain JS with no backend.
// SETUP STEPS (takes ~3 minutes, completely free):
//
//  1. Sign up at https://www.emailjs.com  (free tier: 200 emails/month)
//  2. Add an Email Service:  Dashboard → Email Services → Add Service
//     Connect your ProtonMail (use SMTP option with your ProtonMail Bridge
//     credentials, or use any other provider like Gmail).
//     Note the generated SERVICE_ID (e.g. "service_abc123").
//  3. Create an Email Template:  Dashboard → Email Templates → Create
//     Paste the template below and save. Note the TEMPLATE_ID.
//     Suggested template body:
//       Subject: 🔔 New Cryinder Waitlist Signup
//       To email: {{to_email}}
//       Body:
//         New signup on the Cryinder waitlist!
//         Email: {{from_email}}
//         Queue Spot: {{queue_spot}}
//         Tier: {{tier}}
//         Referral Link: {{ref_link}}
//         Time: {{signup_time}}
//  4. Copy your Public Key: Dashboard → Account → General → Public Key
//  5. Fill in the three values below and you're live.

const EMAILJS_SERVICE_ID  = "service_z0orl9a";
const EMAILJS_TEMPLATE_ID = "template_olzx5sf";
const EMAILJS_PUBLIC_KEY  = "Hj-EOsK-KPNrXOr-oCnNx";
const NOTIFY_EMAIL        = "Cryinder@proton.me";


// --- Waitlist "Swipe Right to Join" Slider Submit ---

const sliderContainer = document.getElementById('submit-slider-container');
const sliderThumb = document.getElementById('slider-thumb');
const sliderGlow = document.getElementById('slider-glow');
const sliderText = document.getElementById('slider-text');
const emailInput = document.getElementById('waitlist-email');
const emailError = document.getElementById('email-error');
const formView = document.getElementById('form-view');
const successView = document.getElementById('success-view');
const waitlistCard = document.getElementById('waitlist-form');

const userSpotVal = document.getElementById('user-spot');
const userTierVal = document.getElementById('user-tier');
const referralUrlInput = document.getElementById('referral-url');
const btnCopyLink = document.getElementById('btn-copy-link');

let sliderIsDragging = false;
let sliderStartX = 0;
let sliderMaxDistance = 0;

// Initialize slider mechanics
function initSliderSubmit() {
  // Calculate dimensions
  const containerWidth = sliderContainer.offsetWidth;
  const thumbWidth = sliderThumb.offsetWidth;
  sliderMaxDistance = containerWidth - thumbWidth - 8; // 4px padding on each side

  sliderThumb.addEventListener('mousedown', startSliderDrag);
  sliderThumb.addEventListener('touchstart', startSliderDrag, { passive: true });

  window.addEventListener('mousemove', moveSliderDrag);
  window.addEventListener('touchmove', moveSliderDrag, { passive: false });

  window.addEventListener('mouseup', endSliderDrag);
  window.addEventListener('touchend', endSliderDrag);
}

function startSliderDrag(e) {
  if (sliderContainer.classList.contains('success') || sliderContainer.classList.contains('loading')) return;
  
  sliderIsDragging = true;
  sliderThumb.style.transition = 'none';
  sliderGlow.style.transition = 'none';
  
  const clientX = e.type.includes('touch') ? e.touches[0].clientX : e.clientX;
  sliderStartX = clientX;
}

function moveSliderDrag(e) {
  if (!sliderIsDragging) return;
  
  const clientX = e.type.includes('touch') ? e.touches[0].clientX : e.clientX;
  let deltaX = clientX - sliderStartX;
  
  // Confined boundaries
  deltaX = Math.max(0, Math.min(deltaX, sliderMaxDistance));
  
  sliderThumb.style.transform = `translateX(${deltaX}px)`;
  
  const percentage = (deltaX / sliderMaxDistance) * 100;
  sliderGlow.style.width = `${percentage}%`;
  
  // Fade out label as you slide right
  sliderText.style.opacity = (100 - percentage * 1.5) / 100;
}

function endSliderDrag() {
  if (!sliderIsDragging) return;
  sliderIsDragging = false;
  
  const currentTransform = getTranslateX(sliderThumb);
  
  // Require sliding at least 92% of the track to submit
  if (currentTransform >= sliderMaxDistance * 0.92) {
    // Lock slider at the right end
    sliderThumb.style.transform = `translateX(${sliderMaxDistance}px)`;
    sliderGlow.style.width = '100%';
    sliderText.style.opacity = 0;
    
    // Trigger Waitlist validation and submission
    submitWaitlistForm();
  } else {
    // Reset thumb to starting position
    resetSlider();
  }
}

function getTranslateX(element) {
  const style = window.getComputedStyle(element);
  const matrix = new WebKitCSSMatrix(style.transform);
  return matrix.m41;
}

function resetSlider() {
  sliderThumb.style.transition = 'transform 0.3s cubic-bezier(0.165, 0.84, 0.44, 1)';
  sliderGlow.style.transition = 'width 0.3s cubic-bezier(0.165, 0.84, 0.44, 1)';
  sliderThumb.style.transform = 'translateX(0px)';
  sliderGlow.style.width = '0%';
  sliderText.style.opacity = 1;
}

function validateEmail(email) {
  const re = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return re.test(String(email).toLowerCase());
}

function submitWaitlistForm() {
  const email = emailInput.value.trim();
  
  if (!validateEmail(email)) {
    // Show validation error
    emailError.style.display = 'block';
    emailInput.classList.add('error');
    
    // Visual error shake on waitlist card
    waitlistCard.style.animation = 'shake 0.4s ease';
    setTimeout(() => {
      waitlistCard.style.animation = '';
    }, 400);

    resetSlider();
    return;
  }
  
  // Valid email, proceed to submit
  emailError.style.display = 'none';
  emailInput.classList.remove('error');
  emailInput.disabled = true;
  sliderContainer.classList.add('loading');
  sliderText.style.opacity = 1;
  sliderText.innerText = 'REGISTERING...';
  
  // Dynamic registry data creation
  const randomQueueNum = Math.floor(Math.random() * 2400) + 1500;
  const refCode = Math.floor(Math.random() * 0xffffffff).toString(16);
  const referralLink = `https://cryinder.app/join?ref=${refCode}`;
  
  let userTier = 'Bronze';
  if (randomQueueNum < 1800) userTier = 'Gold';
  else if (randomQueueNum < 2800) userTier = 'Silver';
  
  const waitlistUser = {
    email: email,
    queueNumber: randomQueueNum,
    tier: userTier,
    refLink: referralLink
  };

  const handleRegistrationSuccess = () => {
    sliderContainer.classList.remove('loading');
    sliderContainer.classList.add('success');
    sliderText.innerText = 'JOINED!';
    
    // Save state in LocalStorage to preserve registrations
    localStorage.setItem('cryinder_waitlist_user', JSON.stringify(waitlistUser));
    
    // Populate success panel dashboard
    userSpotVal.innerText = `#${randomQueueNum.toLocaleString()}`;
    userTierVal.innerText = userTier;
    referralUrlInput.value = referralLink;
    
    // Setup social share links
    setupShareLinks(randomQueueNum, referralLink);

    // Slide out the form, slide in success dashboard
    setTimeout(() => {
      formView.style.display = 'none';
      successView.style.display = 'flex';
      waitlistCard.classList.add('success-border');
    }, 600);

    // --- Send notification email via EmailJS (fire-and-forget) ---
    if (EMAILJS_SERVICE_ID && EMAILJS_TEMPLATE_ID && EMAILJS_PUBLIC_KEY) {
      emailjs.init({ publicKey: EMAILJS_PUBLIC_KEY });
      emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, {
        to_email:    NOTIFY_EMAIL,
        from_email:  email,
        queue_spot:  `#${randomQueueNum.toLocaleString()}`,
        tier:        userTier,
        ref_link:    referralLink,
        signup_time: new Date().toUTCString()
      }).catch(err => console.warn('EmailJS notification failed:', err));
    }
  };

  // If the user has configured Google Sheet webhook, submit it
  if (GOOGLE_SHEET_SCRIPT_URL) {
    fetch(GOOGLE_SHEET_SCRIPT_URL, {
      method: 'POST',
      mode: 'no-cors', // standard Apps Script POST redirect requirement
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(waitlistUser)
    })
    .then(() => {
      handleRegistrationSuccess();
    })
    .catch((error) => {
      console.error('Waitlist submission failed:', error);
      sliderText.innerText = 'ERROR! TRY AGAIN';
      setTimeout(() => {
        emailInput.disabled = false;
        sliderContainer.classList.remove('loading');
        resetSlider();
      }, 1500);
    });
  } else {
    // Simulate waitlist subscription API request
    setTimeout(() => {
      handleRegistrationSuccess();
    }, 1000);
  }
}

// Keyframe CSS injection for form shake animation
const styleSheet = document.createElement("style");
styleSheet.innerText = `
  @keyframes shake {
    0%, 100% { transform: translateX(0); }
    20%, 60% { transform: translateX(-6px); }
    40%, 80% { transform: translateX(6px); }
  }
`;
document.head.appendChild(styleSheet);


// --- Referral / Sharing Logic ---

btnCopyLink.addEventListener('click', () => {
  referralUrlInput.select();
  referralUrlInput.setSelectionRange(0, 99999); // Mobile compatibility
  
  navigator.clipboard.writeText(referralUrlInput.value)
    .then(() => {
      btnCopyLink.classList.add('copied');
      btnCopyLink.innerHTML = `
        <svg viewBox="0 0 24 24">
          <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
        </svg>
      `;
      
      setTimeout(() => {
        btnCopyLink.classList.remove('copied');
        btnCopyLink.innerHTML = `
          <svg viewBox="0 0 24 24">
            <path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/>
          </svg>
        `;
      }, 2000);
    });
});

function setupShareLinks(spot, refLink) {
  const shareText = encodeURIComponent(`I just joined the waitlist for @Cryinderapp — discover tokens in one swipe! 🚀\n\nI secured spot #${spot.toLocaleString()} in the queue. Get early access here:`);
  
  document.getElementById('share-twitter').href = `https://twitter.com/intent/tweet?text=${shareText}&url=${encodeURIComponent(refLink)}`;
  document.getElementById('share-telegram').href = `https://t.me/share/url?url=${encodeURIComponent(refLink)}&text=${shareText}`;
}


// --- Initialization Lifecycle ---

window.addEventListener('DOMContentLoaded', () => {
  // Setup Waitlist submission slider dragging
  initSliderSubmit();
  
  // Recalculate slider boundaries on window resizing
  window.addEventListener('resize', () => {
    const containerWidth = sliderContainer.offsetWidth;
    const thumbWidth = sliderThumb.offsetWidth;
    sliderMaxDistance = containerWidth - thumbWidth - 8;
  });

  // Restore waitlist submission from localStorage if it exists
  const savedUser = localStorage.getItem('cryinder_waitlist_user');
  if (savedUser) {
    const user = JSON.parse(savedUser);
    
    // Populate dashboard with local registry data
    userSpotVal.innerText = `#${user.queueNumber.toLocaleString()}`;
    userTierVal.innerText = user.tier;
    referralUrlInput.value = user.refLink;
    emailInput.value = user.email;
    
    setupShareLinks(user.queueNumber, user.refLink);

    // Swap views immediately
    formView.style.display = 'none';
    successView.style.display = 'flex';
    waitlistCard.classList.add('success-border');
  }
});

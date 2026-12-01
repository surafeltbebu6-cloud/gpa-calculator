// ================= DATA =================
// Grade -> Grade Point. The user can only pick a grade; the point is never typed.
const GRADE_POINTS = {
  "A": 4.00, "A-": 3.75, "B+": 3.50, "B": 3.00, "B-": 2.75,
  "C+": 2.50, "C": 2.00, "C-": 1.75, "D": 1.00, "F": 0.00
};
const CREDIT_HOURS = [1, 2, 3, 4, 5, 6];
const MAX_COURSES = 8;

// ================= CALCULATION LOGIC =================

function getGradePoint(grade) {
  return GRADE_POINTS[grade];
}

// Quality Point = Credit Hour x Grade Point
function getQualityPoint(creditHour, grade) {
  return creditHour * getGradePoint(grade);
}

// GPA = Total Quality Points / Total Credit Hours, rounded to 2 decimals
function calculateGPA(courses) {
  let totalQualityPoints = 0;
  let totalCredits = 0;
  for (const course of courses) {
    totalQualityPoints += getQualityPoint(course.credit, course.grade);
    totalCredits += course.credit;
  }
  const gpa = totalCredits === 0 ? 0 : Math.round((totalQualityPoints / totalCredits + Number.EPSILON) * 100) / 100;
  return { gpa, totalCredits, totalQualityPoints };
}

// Message is chosen from the rounded GPA, the same number the student sees.
// GPA > 3.50 is Excellent (3.50 is NOT included); GPA <= 3.00 is the last group (3.00 IS included).
function getResultMessage(gpa) {
  if (gpa > 3.5) return "🎉👏 Excellent! Great achievement!";
  if (gpa > 3.0) return "😄 Great work!";
  return "💃 Tetenkek wendme!";
}

// Checks one course and returns an object of friendly error messages (empty = valid)
function validateCourse(course) {
  const errors = {};
  if (!course.name.trim()) errors.name = "Please enter a course name.";
  if (!CREDIT_HOURS.includes(Number(course.credit))) errors.credit = "Please select a credit hour.";
  if (!Object.prototype.hasOwnProperty.call(GRADE_POINTS, course.grade)) errors.grade = "Please select a grade.";
  return errors;
}

// ================= PAGE LOGIC (browser only) =================
function startApp() {
  const $ = (id) => document.getElementById(id);
  const list = $("course-list");
  const template = $("course-template");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Cards being removed are ignored immediately so counts and numbers stay correct
  const getActiveCards = () => [...list.querySelectorAll(".course:not(.removing)")];

  // Reads the values typed/selected in one card (courses live only in the page, nothing is stored)
  function readCard(card) {
    return {
      name: card.querySelector(".f-name").value,
      credit: Number(card.querySelector(".f-credit").value),
      grade: card.querySelector(".f-grade").value
    };
  }

  function addOption(select, value, text, isPlaceholder) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = text;
    if (isPlaceholder) { option.disabled = true; option.selected = true; }
    select.appendChild(option);
  }

  function addCourse() {
    if (getActiveCards().length >= MAX_COURSES) return;
    const card = template.content.firstElementChild.cloneNode(true);

    const creditSelect = card.querySelector(".f-credit");
    addOption(creditSelect, "", "Select", true);
    CREDIT_HOURS.forEach((hours) => addOption(creditSelect, hours, hours));

    const gradeSelect = card.querySelector(".f-grade");
    addOption(gradeSelect, "", "Select", true);
    Object.keys(GRADE_POINTS).forEach((grade) => addOption(gradeSelect, grade, grade));

    list.appendChild(card);
    refreshLayout();
    hideResult();
  }

  // Renumbers cards, hides Remove on Course 1, and controls the Add button
  function refreshLayout() {
    const cards = getActiveCards();
    cards.forEach((card, index) => {
      card.querySelector(".course-num").textContent = index + 1;
      card.querySelector(".remove-btn").hidden = index === 0;
    });
    const full = cards.length >= MAX_COURSES;
    $("add-btn").disabled = full;
    $("max-note").hidden = !full;
  }

  // Shows Grade Point and Quality Point (read-only) for one card
  function updateCardValues(card) {
    const { credit, grade } = readCard(card);
    const hasGrade = Object.prototype.hasOwnProperty.call(GRADE_POINTS, grade);
    card.querySelector(".v-gp").textContent = "🔒 " + (hasGrade ? getGradePoint(grade).toFixed(2) : "—");
    card.querySelector(".v-qp").textContent = hasGrade && credit ? getQualityPoint(credit, grade).toFixed(2) : "—";
  }

  function removeCourse(card) {
    card.classList.add("removing");
    refreshLayout();
    hideResult();
    setTimeout(() => card.remove(), 220);
  }

  function resetAll() {
    list.innerHTML = "";
    addCourse(); // back to just Course 1
    hideResult();
  }

  function hideResult() { $("result").hidden = true; }

  // Checks every card, shows inline errors, returns the courses (or null if any are incomplete)
  function collectValidCourses() {
    let firstInvalid = null;
    const courses = [];
    getActiveCards().forEach((card) => {
      const course = readCard(card);
      const errors = validateCourse(course);
      [["name", ".f-name"], ["credit", ".f-credit"], ["grade", ".f-grade"]].forEach(([key, selector]) => {
        card.querySelector(".err-" + key).textContent = errors[key] || "";
        card.querySelector(selector).classList.toggle("invalid", Boolean(errors[key]));
        if (errors[key] && !firstInvalid) firstInvalid = card.querySelector(selector);
      });
      if (Object.keys(errors).length === 0) courses.push({ ...course, name: course.name.trim() });
    });
    if (firstInvalid) {
      firstInvalid.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "center" });
      firstInvalid.focus({ preventScroll: true });
      return null;
    }
    return courses;
  }

  // Counts the GPA up from 0 for a smooth effect
  function animateNumber(element, target) {
    if (reducedMotion) { element.textContent = target.toFixed(2); return; }
    const start = performance.now();
    function step(now) {
      const progress = Math.min((now - start) / 900, 1);
      element.textContent = (target * (1 - Math.pow(1 - progress, 3))).toFixed(2);
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  // Light floating celebration emojis
  function launchCelebration() {
    if (reducedMotion) return;
    const symbols = ["🎉", "✨", "🎊", "⭐"];
    for (let i = 0; i < 32; i++) {
      const piece = document.createElement("span");
      piece.className = "confetti";
      piece.textContent = symbols[i % symbols.length];
      piece.style.left = Math.random() * 100 + "vw";
      piece.style.fontSize = 14 + Math.random() * 14 + "px";
      piece.style.animationDelay = Math.random() * 0.6 + "s";
      piece.style.animationDuration = 2 + Math.random() * 1.5 + "s";
      piece.style.setProperty("--drift", Math.random() * 120 - 60 + "px");
      document.body.appendChild(piece);
      setTimeout(() => piece.remove(), 4500);
    }
  }

  function showResult(courses) {
    const { gpa, totalCredits, totalQualityPoints } = calculateGPA(courses);

    $("stat-courses").textContent = courses.length;
    $("stat-credits").textContent = totalCredits;
    $("stat-quality").textContent = totalQualityPoints.toFixed(2);
    $("gpa-message").textContent = getResultMessage(gpa);

    const breakdown = $("breakdown-list");
    breakdown.innerHTML = "";
    courses.forEach((course) => {
      const point = getGradePoint(course.grade);
      const item = document.createElement("li");
      [["b-name", course.name], ["b-grade", course.grade],
       ["b-calc", course.credit + " × " + point.toFixed(2) + " = " + getQualityPoint(course.credit, course.grade).toFixed(2)]
      ].forEach(([className, text]) => {
        const span = document.createElement("span");
        span.className = className;
        span.textContent = text; // textContent keeps typed names safe
        item.appendChild(span);
      });
      breakdown.appendChild(item);
    });

    const result = $("result");
    result.hidden = false;
    result.classList.remove("show");
    void result.offsetWidth; // restart the animation
    result.classList.add("show");
    animateNumber($("gpa-number"), gpa);
    if (gpa > 3.5) launchCelebration();
    result.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
  }

  // ----- Events -----
  list.addEventListener("input", handleChange);
  list.addEventListener("change", handleChange);
  function handleChange(event) {
    const card = event.target.closest(".course");
    if (!card) return;
    updateCardValues(card);
    event.target.classList.remove("invalid");
    const errorBox = event.target.parentElement.querySelector(".err");
    if (errorBox) errorBox.textContent = "";
    hideResult(); // old result would be out of date
  }
  list.addEventListener("click", (event) => {
    const button = event.target.closest(".remove-btn");
    if (button) removeCourse(button.closest(".course"));
  });

  $("add-btn").addEventListener("click", addCourse);
  $("calc-btn").addEventListener("click", () => {
    const courses = collectValidCourses();
    if (courses) showResult(courses);
  });
  $("reset-btn").addEventListener("click", resetAll);
  $("again-btn").addEventListener("click", () => {
    resetAll();
    window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
  });

  addCourse(); // Course 1 appears automatically
}

if (typeof document !== "undefined") startApp();
if (typeof module !== "undefined") module.exports = { GRADE_POINTS, CREDIT_HOURS, MAX_COURSES, getGradePoint, getQualityPoint, calculateGPA, getResultMessage, validateCourse };

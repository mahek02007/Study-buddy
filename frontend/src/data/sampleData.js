// Temporary sample data for dashboard preview widgets only.
// User identity & authentication use the real PostgreSQL backend API.

export const SAMPLE_STUDENT = {
  name: 'Student',
  dailyGoalHours: 4,
  completedGoalHours: 2.8,
  totalStudyHours: 142.5,
  weeklyStudyHours: 24.5,
  currentStreakDays: 12,
  bestStreakDays: 21,
  motivationalQuote:
    'Small focused sessions beat marathon cramming. One concept mastered today makes tomorrow twice as easy!',
};

export const SAMPLE_NOTIFICATIONS = [
  {
    id: 'n1',
    title: 'Quiz reminder',
    detail: 'Organic Chemistry quick quiz is scheduled for 4:30 PM.',
    time: '15m ago',
    tone: 'peach',
    unread: true,
  },
  {
    id: 'n2',
    title: '12-day streak milestone!',
    detail: 'You hit your daily study goal 12 days in a row. Keep going!',
    time: '2h ago',
    tone: 'mint',
    unread: true,
  },
  {
    id: 'n3',
    title: 'Flashcards due',
    detail: '8 Linear Algebra cards are ready for spaced review.',
    time: 'Yesterday',
    tone: 'lavender',
    unread: false,
  },
];

export const SAMPLE_TASKS = [
  {
    id: 't1',
    title: 'Revise Eigenvalues & Eigenvectors',
    subject: 'Mathematics',
    due: 'Today · 3:00 PM',
    priority: 'High',
    duration: '45 min',
    tone: 'lavender',
    completed: false,
  },
  {
    id: 't2',
    title: 'Summarize Photosynthesis Light Reactions',
    subject: 'Biology',
    due: 'Today · 5:00 PM',
    priority: 'Medium',
    duration: '30 min',
    tone: 'mint',
    completed: true,
  },
  {
    id: 't3',
    title: 'Solve 15 Electrostatics MCQs',
    subject: 'Physics',
    due: 'Tomorrow · 9:30 AM',
    priority: 'High',
    duration: '60 min',
    tone: 'peach',
    completed: false,
  },
  {
    id: 't4',
    title: 'Review Modern History Timeline Notes',
    subject: 'History',
    due: 'Tomorrow · 2:00 PM',
    priority: 'Low',
    duration: '25 min',
    tone: 'cream',
    completed: false,
  },
  {
    id: 't5',
    title: 'Practice Python Recursion Problems',
    subject: 'Computer Science',
    due: 'Wed · 6:00 PM',
    priority: 'Medium',
    duration: '40 min',
    tone: 'lavender',
    completed: false,
  },
];

export const SAMPLE_TODAY_SCHEDULE = [
  {
    id: 's1',
    time: '09:00 AM',
    endTime: '10:15 AM',
    title: 'Calculus III — Multiple Integrals',
    type: 'Deep Focus',
    tone: 'lavender',
    status: 'completed',
  },
  {
    id: 's2',
    time: '11:00 AM',
    endTime: '11:45 AM',
    title: 'Biology Flashcard Sprint',
    type: 'Active Recall',
    tone: 'mint',
    status: 'completed',
  },
  {
    id: 's3',
    time: '02:30 PM',
    endTime: '03:30 PM',
    title: 'Linear Algebra Problem Set',
    type: 'Practice',
    tone: 'peach',
    status: 'current',
  },
  {
    id: 's4',
    time: '04:30 PM',
    endTime: '05:00 PM',
    title: 'Organic Chemistry Mini Quiz',
    type: 'Quiz',
    tone: 'cream',
    status: 'upcoming',
  },
  {
    id: 's5',
    time: '07:00 PM',
    endTime: '07:45 PM',
    title: 'Evening Recap & Tomorrow Plan',
    type: 'Review',
    tone: 'lavender',
    status: 'upcoming',
  },
];

export const SAMPLE_SUBJECT_PROGRESS = [
  { id: 'sub1', name: 'Mathematics', topicCount: '18 / 22 topics', progress: 82, hours: 38.5, tone: 'lavender', barColor: 'lavender' },
  { id: 'sub2', name: 'Physics', topicCount: '13 / 20 topics', progress: 65, hours: 29.0, tone: 'peach', barColor: 'peach' },
  { id: 'sub3', name: 'Biology', topicCount: '19 / 21 topics', progress: 90, hours: 31.2, tone: 'mint', barColor: 'mint' },
  { id: 'sub4', name: 'Computer Science', topicCount: '11 / 16 topics', progress: 69, hours: 26.8, tone: 'cream', barColor: 'lavender' },
];

export const SAMPLE_QUIZ_PERFORMANCE = [
  { id: 'q1', label: 'Algebra', score: 78, date: 'Dec 08', fullName: 'Linear Algebra Quiz 2' },
  { id: 'q2', label: 'Optics', score: 72, date: 'Dec 11', fullName: 'Ray Optics Practice' },
  { id: 'q3', label: 'Cells', score: 91, date: 'Dec 13', fullName: 'Cell Biology Check' },
  { id: 'q4', label: 'DSA', score: 85, date: 'Dec 15', fullName: 'Trees & Graphs Quiz' },
  { id: 'q5', label: 'Calculus', score: 88, date: 'Dec 17', fullName: 'Integrals Rapid Test' },
  { id: 'q6', label: 'Organic', score: 94, date: 'Dec 19', fullName: 'Reaction Mechanisms' },
];

export const SAMPLE_WEEKLY_HOURS = [
  { day: 'Mon', hours: 3.2, goal: 4 },
  { day: 'Tue', hours: 4.1, goal: 4 },
  { day: 'Wed', hours: 2.8, goal: 4 },
  { day: 'Thu', hours: 4.5, goal: 4 },
  { day: 'Fri', hours: 3.9, goal: 4 },
  { day: 'Sat', hours: 3.2, goal: 4 },
  { day: 'Sun', hours: 2.8, goal: 4 },
];

export const SAMPLE_QUIZZES_LIST = [
  { id: 'qz1', title: 'Eigenvalues & Matrix Diagonalization', subject: 'Mathematics', questions: 10, duration: '15 min', difficulty: 'Medium', bestScore: 88, tone: 'lavender' },
  { id: 'qz2', title: 'Electrostatics & Gauss’s Law', subject: 'Physics', questions: 12, duration: '20 min', difficulty: 'Hard', bestScore: 76, tone: 'peach' },
  { id: 'qz3', title: 'Cell Division & Genetics Basics', subject: 'Biology', questions: 8, duration: '10 min', difficulty: 'Easy', bestScore: 95, tone: 'mint' },
  { id: 'qz4', title: 'Recursion & Dynamic Programming', subject: 'Computer Science', questions: 10, duration: '20 min', difficulty: 'Medium', bestScore: 84, tone: 'cream' },
];

export const SAMPLE_QUIZ_QUESTIONS = [
  {
    id: 'qq1',
    question: 'If λ is an eigenvalue of an invertible matrix A, what is the corresponding eigenvalue of A⁻¹?',
    options: ['−λ', '1 / λ', 'λ²', '1 − λ'],
    answerIndex: 1,
    explanation: 'Since Av = λv, multiplying both sides by A⁻¹ gives v = λA⁻¹v, so A⁻¹v = (1/λ)v.',
  },
  {
    id: 'qq2',
    question: 'Which organelle is primarily responsible for producing ATP during cellular respiration?',
    options: ['Ribosome', 'Golgi apparatus', 'Mitochondrion', 'Lysosome'],
    answerIndex: 2,
    explanation: 'Mitochondria carry out oxidative phosphorylation to generate most of the cell’s ATP.',
  },
  {
    id: 'qq3',
    question: 'What is the time complexity of binary search on a sorted array of n elements?',
    options: ['O(n)', 'O(log n)', 'O(n log n)', 'O(1)'],
    answerIndex: 1,
    explanation: 'Each comparison halves the remaining search space, resulting in logarithmic time.',
  },
];

export const SAMPLE_NOTES = [
  {
    id: 'note1',
    title: 'Newton’s Laws — Quick Intuition',
    subject: 'Physics',
    updated: '2 hours ago',
    tone: 'peach',
    content: '1. Inertia: Objects resist changes to velocity unless a net external force acts.\n2. F = ma: Acceleration scales directly with net force and inversely with mass.\n3. Action–Reaction: Forces always come in equal, opposite pairs acting on different bodies.',
  },
  {
    id: 'note2',
    title: 'Linear Algebra Cheat Sheet',
    subject: 'Mathematics',
    updated: 'Yesterday',
    tone: 'lavender',
    content: '• Determinant = 0 means matrix is singular.\n• Trace(A) = sum of eigenvalues.\n• det(A) = product of eigenvalues.',
  },
  {
    id: 'note3',
    title: 'Photosynthesis: Light vs Calvin Cycle',
    subject: 'Biology',
    updated: 'Dec 16',
    tone: 'mint',
    content: 'Light-dependent reactions occur in the thylakoid membrane and produce ATP + NADPH while releasing O₂.\n\nThe Calvin Cycle happens in the stroma and uses ATP + NADPH to fix CO₂ into glucose.',
  },
  {
    id: 'note4',
    title: 'Big-O Complexity Essentials',
    subject: 'Computer Science',
    updated: 'Dec 14',
    tone: 'cream',
    content: 'O(1) Constant → Hash lookup\nO(log n) Logarithmic → Binary search\nO(n) Linear → Single scan\nO(n log n) Linearithmic → Merge sort\nO(n²) Quadratic → Nested loops',
  },
];

export const SAMPLE_FLASHCARDS = [
  { id: 'fc1', subject: 'Mathematics', front: 'What is the geometric meaning of the determinant of a 2×2 matrix?', back: 'It equals the signed scaling factor of area when the matrix transforms a unit square.', tone: 'lavender' },
  { id: 'fc2', subject: 'Physics', front: 'State Ohm’s Law and define each variable.', back: 'V = I × R, where V is voltage (volts), I is current (amperes), and R is resistance (ohms).', tone: 'peach' },
  { id: 'fc3', subject: 'Biology', front: 'What is the difference between mitosis and meiosis?', back: 'Mitosis produces 2 identical diploid cells; meiosis produces 4 diverse haploid gametes.', tone: 'mint' },
  { id: 'fc4', subject: 'Computer Science', front: 'Why does a stack follow LIFO ordering?', back: 'Last In, First Out: elements are pushed onto and popped from the top of the stack.', tone: 'cream' },
];

export const SAMPLE_TUTOR_MESSAGES = [
  {
    id: 'm1',
    role: 'assistant',
    time: 'Sample Preview',
    text: 'Hi! I’m your Study Buddy tutor preview. Once the backend LLM API is connected, I’ll break down tough concepts step by step.',
  },
  {
    id: 'm2',
    role: 'user',
    time: 'Sample Preview',
    text: 'Can you explain eigenvalues in a really intuitive way?',
  },
  {
    id: 'm3',
    role: 'assistant',
    time: 'Sample Preview',
    text: 'Think of a matrix transformation as stretching a rubber sheet. Most arrows rotate, while eigenvectors stay on their exact same line—scaling only by their eigenvalue (λ)!',
  },
];

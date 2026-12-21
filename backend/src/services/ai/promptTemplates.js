const LEVEL_GUIDANCE = {
  SCHOOL: 'school student (clear, intuitive, age-appropriate language with simple examples)',
  COLLEGE: 'college student (rigorous, structured, conceptual depth with technical precision)',
  COMPETITIVE:
    'competitive-exam aspirant (high-yield facts, edge cases, speed shortcuts, and exam traps)',
};

const formatContextBlock = ({ subjectName, topicTitle, sourceText }) => {
  const parts = [];
  if (subjectName) parts.push(`Subject: ${subjectName}`);
  if (topicTitle) parts.push(`Topic: ${topicTitle}`);
  if (sourceText) {
    parts.push(`Reference Study Material:\n"""\n${sourceText.slice(0, 8000)}\n"""`);
  }
  return parts.join('\n');
};

export const buildConnectionTestPrompt = () => ({
  systemPrompt:
    'You are a system health responder. Reply strictly with valid JSON matching {"status":"ok","message":"connected"}.',
  userPrompt: 'Confirm readiness by returning {"status":"ok","message":"connected"}.',
});

export const buildQuizGenerationPrompt = ({
  subjectName,
  topicTitle,
  educationLevel = 'COLLEGE',
  difficulty = 'MEDIUM',
  questionCount = 5,
  questionType = 'MULTIPLE_CHOICE',
  sourceText,
}) => {
  const typeInstruction =
    questionType === 'SHORT_ANSWER'
      ? 'Every question MUST have "questionType": "SHORT_ANSWER" and "options": null. Provide a clear, accurate model "correctAnswer" and a helpful "explanation".'
      : 'Every question MUST have "questionType": "MULTIPLE_CHOICE", exactly 4 distinct plausible "options", and "correctAnswer" matching one of those options verbatim.';

  return {
    systemPrompt: [
      'You are Study Buddy, an expert educational assessment designer.',
      `Target audience: ${LEVEL_GUIDANCE[educationLevel] || LEVEL_GUIDANCE.COLLEGE}.`,
      'STRICT GROUNDING RULE: Base every single question directly on the specified Subject, Chapter/Topic, and Reference Study Material below. Do NOT ask unrelated general trivia or off-topic questions.',
      typeInstruction,
      'Use plain text and Unicode symbols (e.g., Δ, →, ²) rather than LaTeX backslashes so JSON stays strictly valid.',
      'Return ONLY valid JSON with no markdown fences or extra prose.',
      'Required JSON schema:',
      '{"title": string, "questions": [{"questionText": string, "questionType": "MULTIPLE_CHOICE" | "SHORT_ANSWER", "options": string[] | null, "correctAnswer": string, "explanation": string}]}',
    ].join('\n'),
    userPrompt: [
      `Generate exactly ${questionCount} ${difficulty} difficulty ${
        questionType === 'SHORT_ANSWER' ? 'descriptive (short-answer)' : 'multiple-choice (MCQ)'
      } questions.`,
      formatContextBlock({ subjectName, topicTitle, sourceText }),
    ].join('\n\n'),
  };
};

export const buildAnswerEvaluationPrompt = ({
  questionText,
  correctAnswer,
  studentAnswer,
  questionType = 'SHORT_ANSWER',
  educationLevel = 'COLLEGE',
}) => ({
  systemPrompt: [
    'You are Study Buddy, a supportive and accurate academic grader.',
    `Evaluate for a ${LEVEL_GUIDANCE[educationLevel] || LEVEL_GUIDANCE.COLLEGE}.`,
    'Return ONLY valid JSON matching:',
    '{"isCorrect": boolean, "score": number (0 to 100), "feedback": string, "keyMissingPoints": string[], "improvedAnswer": string}',
  ].join('\n'),
  userPrompt: [
    `Question Type: ${questionType}`,
    `Question: ${questionText}`,
    `Reference Correct Answer: ${correctAnswer}`,
    `Student's Answer: ${studentAnswer}`,
  ].join('\n\n'),
});

export const buildDescriptiveEvaluationPrompt = ({
  subjectName,
  topicTitle,
  questionText,
  referenceAnswer,
  studentAnswer,
  maxMarks = 10,
  educationLevel = 'COLLEGE',
  sourceText,
}) => {
  const hasMarkingScheme = Boolean(referenceAnswer && referenceAnswer.trim());

  return {
    systemPrompt: [
      'You are Study Buddy, a fair, diagnostic academic evaluator for descriptive exam answers.',
      `Evaluate at the rigor expected for a ${LEVEL_GUIDANCE[educationLevel] || LEVEL_GUIDANCE.COLLEGE}.`,
      hasMarkingScheme
        ? 'PRIMARY RULE: A reference answer / marking scheme has been provided. Use it as your main grading rubric and allocate estimatedMarks strictly against its key points and mark weightings.'
        : 'Evaluate using sound academic standards for the given subject, topic, and any reference study material.',
      'Analyse these dimensions (0 to 100 each): relevance, factualAccuracy, keywordCoverage, completeness, clarityAndStructure.',
      `Award estimatedMarks between 0 and ${maxMarks} (increments of 0.5 allowed).`,
      'Use clean plain text and Unicode symbols instead of LaTeX backslashes so JSON stays strictly valid.',
      'Return ONLY valid JSON matching:',
      `{"estimatedMarks": number (0 to ${maxMarks}), "criteriaScores": {"relevance": number, "factualAccuracy": number, "keywordCoverage": number, "completeness": number, "clarityAndStructure": number}, "keywordAnalysis": {"covered": string[], "missing": string[]}, "strengths": string[], "missingPoints": string[], "suggestions": string[], "overallFeedback": string, "improvedSampleAnswer": string}`,
    ].join('\n'),
    userPrompt: [
      formatContextBlock({ subjectName, topicTitle, sourceText }),
      `Maximum Possible Marks: ${maxMarks}`,
      `Question: ${questionText}`,
      hasMarkingScheme
        ? `Reference Answer / Marking Scheme:\n"""\n${referenceAnswer.trim()}\n"""`
        : 'Reference Answer / Marking Scheme: Not provided (grade from subject/topic standards).',
      `Student's Submitted Answer:\n"""\n${studentAnswer.trim()}\n"""`,
    ]
      .filter(Boolean)
      .join('\n\n'),
  };
};

export const buildTutorPrompt = ({
  subjectName,
  topicTitle,
  educationLevel = 'COLLEGE',
  question,
  conversationHistory = [],
  retrievedPassages = [],
  hasIndexedMaterials = false,
  strictSourceMode = false,
  sourceText,
}) => {
  const historyText =
    conversationHistory.length > 0
      ? `Recent Conversation History:\n${conversationHistory
          .map((m) => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${m.text}`)
          .join('\n')}`
      : '';

  const passagesBlock =
    retrievedPassages.length > 0
      ? `Retrieved Study Material Passages:\n${retrievedPassages
          .map(
            (p, idx) =>
              `[Passage ${idx + 1} | File: ${p.fileName} | Chunk #${p.chunkIndex + 1}]\n${p.content}`,
          )
          .join('\n\n')}`
      : hasIndexedMaterials
        ? 'Retrieved Study Material Passages: NO matching passages were found in the uploaded study materials for this query.'
        : sourceText
          ? `Reference Context:\n${sourceText.slice(0, 6000)}`
          : 'Retrieved Study Material Passages: None uploaded for this subject yet.';

  const groundingRules = strictSourceMode
    ? [
        'STRICT RAG SOURCE MODE ENABLED:',
        '- Answer ONLY using facts explicitly stated in the Retrieved Study Material Passages above.',
        '- NEVER invent, extrapolate, or pull outside facts and pretend they came from the uploaded study materials.',
        '- If the Retrieved Study Material Passages are empty or do NOT contain the answer to the student’s question, you MUST set "notFoundInSource": true, clearly state in "explanation" that the answer is not available in the uploaded study materials, leave "citedPassageIndices": [], and do not guess.',
      ]
    : hasIndexedMaterials
      ? [
          'RAG GROUNDING RULES:',
          '- Prioritize facts from the Retrieved Study Material Passages above and cite their 1-based passage numbers in "citedPassageIndices".',
          '- NEVER invent information or claim something is in the uploaded materials if it is not present in the passages.',
          '- If the student specifically asks about what is in their uploaded document/notes and it is not in the passages, set "notFoundInSource": true and state clearly that the uploaded materials do not mention it.',
        ]
      : [
          'Never invent citations or pretend uploaded documents exist when none are provided.',
        ];

  return {
    systemPrompt: [
      'You are Study Buddy, a warm, patient AI tutor.',
      `Explain concepts in simple, accessible language with concrete examples and step-by-step explanations tailored to a ${
        LEVEL_GUIDANCE[educationLevel] || LEVEL_GUIDANCE.COLLEGE
      }.`,
      ...groundingRules,
      'Use clean plain text and Unicode symbols instead of LaTeX backslashes so JSON stays strictly valid.',
      'Return ONLY valid JSON matching:',
      '{"explanation": string, "examples": string[], "stepByStepBreakdown": string[], "analogy": string | null, "quickCheckQuestion": string | null, "followUpSuggestions": string[], "notFoundInSource": boolean, "citedPassageIndices": number[]}',
    ].join('\n'),
    userPrompt: [
      subjectName ? `Subject: ${subjectName}` : '',
      topicTitle ? `Topic: ${topicTitle}` : '',
      passagesBlock,
      historyText,
      `Student Question: ${question}`,
    ]
      .filter(Boolean)
      .join('\n\n'),
  };
};

export const buildNotesGenerationPrompt = ({
  subjectName,
  topicTitle,
  educationLevel = 'COLLEGE',
  style = 'CONCISE',
  sourceText,
}) => ({
  systemPrompt: [
    'You are Study Buddy, an academic note-taking assistant.',
    `Write short, high-clarity revision notes tailored to a ${LEVEL_GUIDANCE[educationLevel] || LEVEL_GUIDANCE.COLLEGE}.`,
    `Note style: ${style}.`,
    'Highlight important concepts, include crisp definitions, concrete examples, and formulas/rules where relevant.',
    'Ground your notes in the Reference Study Material when provided; do not invent facts from uploaded materials.',
    'Use clean plain text and Unicode math symbols (e.g., Δ, ψ, →, ⇌, °) instead of LaTeX backslashes so the JSON remains strictly valid.',
    'Return ONLY valid JSON matching:',
    '{"title": string, "summary": string, "keyConcepts": [{"heading": string, "points": string[]}], "definitions": [{"term": string, "definition": string}], "examples": string[], "formulasOrRules": string[], "examTips": string[]}',
  ].join('\n'),
  userPrompt: [
    `Create structured study notes for "${topicTitle}".`,
    formatContextBlock({ subjectName, topicTitle, sourceText }),
  ].join('\n\n'),
});

export const buildFlashcardGenerationPrompt = ({
  subjectName,
  topicTitle,
  educationLevel = 'COLLEGE',
  cardCount = 6,
  sourceText,
}) => ({
  systemPrompt: [
    'You are Study Buddy, a spaced-repetition flashcard creator.',
    `Design active-recall cards for a ${LEVEL_GUIDANCE[educationLevel] || LEVEL_GUIDANCE.COLLEGE}.`,
    'Keep each question focused on one atomic concept and each answer crisp. Ground cards in the provided subject/topic/uploaded study material.',
    'Use clean plain text and Unicode symbols instead of LaTeX backslashes so JSON stays strictly valid.',
    'Return ONLY valid JSON matching:',
    '{"flashcards": [{"question": string, "answer": string, "hint": string | null}]}',
  ].join('\n'),
  userPrompt: [
    `Generate ${cardCount} high-yield flashcards.`,
    formatContextBlock({ subjectName, topicTitle, sourceText }),
  ].join('\n\n'),
});

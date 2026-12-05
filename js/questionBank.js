/* =========================================
   EXAMWISE - QUESTION BANK
   4 subjects × 2 quizzes × 10 questions.
   "answer" is the index (0-3) of the correct
   option. Every question has an explanation
   that is shown on the results page.
========================================= */

(() => {

    const SUBJECTS = {
        mathematics: {
            key: "mathematics",
            name: "Mathematics",
            iconClass: "quiz-math",
            color: "#FF965E"
        },
        web: {
            key: "web",
            name: "Web Development",
            iconClass: "quiz-web",
            color: "#B9A8F5"
        },
        algorithm: {
            key: "algorithm",
            name: "Algorithm",
            iconClass: "quiz-programming",
            color: "#F2CE70"
        },
        architecture: {
            key: "architecture",
            name: "Computer Architecture",
            iconClass: "quiz-database",
            color: "#8BD0B0"
        }
    };

    const QUIZZES = [

        // =====================================
        // MATHEMATICS
        // =====================================

        {
            id: "math-1",
            subjectKey: "mathematics",
            title: "Basic Mathematics",
            difficulty: "Easy",
            icon: "bi-calculator",
            timeLimit: 10,
            description: "Test your knowledge of equations, fractions, percentages, powers and simple calculus.",
            questions: [
                {
                    question: "Solve the equation 3x + 7 = 22.",
                    options: ["x = 4", "x = 5", "x = 6", "x = 7"],
                    answer: 1,
                    explanation: "Subtract 7 from both sides: 3x = 15. Then divide by 3: x = 5."
                },
                {
                    question: "What is 15% of 240?",
                    options: ["24", "32", "36", "40"],
                    answer: 2,
                    explanation: "15% of 240 = 0.15 × 240 = 36."
                },
                {
                    question: "What is 2/3 + 1/4?",
                    options: ["11/12", "3/7", "5/6", "3/12"],
                    answer: 0,
                    explanation: "Use the common denominator 12: 8/12 + 3/12 = 11/12."
                },
                {
                    question: "What is the value of 2⁵ × 2³?",
                    options: ["128", "64", "1024", "256"],
                    answer: 3,
                    explanation: "When multiplying powers with the same base, add the exponents: 2⁵ × 2³ = 2⁸ = 256."
                },
                {
                    question: "What is the derivative of f(x) = x³ + 2x?",
                    options: ["x² + 2", "3x² + 2", "3x + 2", "3x²"],
                    answer: 1,
                    explanation: "The derivative of x³ is 3x² and the derivative of 2x is 2, so f'(x) = 3x² + 2."
                },
                {
                    question: "What is the slope of the line passing through the points (1, 2) and (3, 8)?",
                    options: ["2", "4", "3", "6"],
                    answer: 2,
                    explanation: "Slope = (y₂ − y₁) / (x₂ − x₁) = (8 − 2) / (3 − 1) = 6 / 2 = 3."
                },
                {
                    question: "What are the solutions of x² − 5x + 6 = 0?",
                    options: ["x = −2 and x = −3", "x = 1 and x = 6", "x = −1 and x = 6", "x = 2 and x = 3"],
                    answer: 3,
                    explanation: "The equation factors as (x − 2)(x − 3) = 0, so x = 2 or x = 3."
                },
                {
                    question: "What is the value of log₁₀(1000)?",
                    options: ["3", "2", "10", "100"],
                    answer: 0,
                    explanation: "10³ = 1000, so log₁₀(1000) = 3."
                },
                {
                    question: "What is the indefinite integral ∫ 2x dx?",
                    options: ["2x² + C", "x + C", "x² + C", "2 + C"],
                    answer: 2,
                    explanation: "The integral of 2x is x² because the derivative of x² is 2x. Add the constant C."
                },
                {
                    question: "What is the mean (average) of 4, 8, 6, 10 and 12?",
                    options: ["7", "8", "6", "10"],
                    answer: 1,
                    explanation: "The sum is 4 + 8 + 6 + 10 + 12 = 40 and there are 5 values, so the mean is 40 / 5 = 8."
                }
            ]
        },

        {
            id: "math-2",
            subjectKey: "mathematics",
            title: "Sets and Logic",
            difficulty: "Medium",
            icon: "bi-pie-chart",
            timeLimit: 10,
            description: "Practise set operations, logical connectives, quantifiers and mathematical reasoning.",
            questions: [
                {
                    question: "Let A = {1, 2, 3, 4} and B = {3, 4, 5}. What is A ∩ B?",
                    options: ["{1, 2, 3, 4, 5}", "{3, 4}", "{1, 2}", "{5}"],
                    answer: 1,
                    explanation: "The intersection contains the elements that belong to both sets: 3 and 4."
                },
                {
                    question: "With A = {1, 2, 3, 4} and B = {3, 4, 5}, what is A ∪ B?",
                    options: ["{3, 4}", "{1, 2, 5}", "{1, 2, 3, 4, 5}", "{1, 2, 3, 4, 3, 4, 5}"],
                    answer: 2,
                    explanation: "The union contains every element of A or B, each written once: {1, 2, 3, 4, 5}."
                },
                {
                    question: "With A = {1, 2, 3, 4} and B = {3, 4, 5}, what is the difference A \\ B?",
                    options: ["{1, 2}", "{5}", "{3, 4}", "{1, 2, 5}"],
                    answer: 0,
                    explanation: "A \\ B contains the elements of A that are not in B: 1 and 2."
                },
                {
                    question: "How many subsets does a set with 4 elements have?",
                    options: ["4", "8", "12", "16"],
                    answer: 3,
                    explanation: "A set with n elements has 2ⁿ subsets (including ∅ and the set itself): 2⁴ = 16."
                },
                {
                    question: "If p is true and q is false, what is the truth value of p ∧ q?",
                    options: ["True", "False", "It cannot be determined", "It depends on p only"],
                    answer: 1,
                    explanation: "A conjunction (AND) is true only when both propositions are true. Here q is false, so p ∧ q is false."
                },
                {
                    question: "When is the implication p → q false?",
                    options: [
                        "When p is false and q is true",
                        "When p and q are both false",
                        "When p is true and q is false",
                        "When p and q are both true"
                    ],
                    answer: 2,
                    explanation: "An implication is false only when the hypothesis p is true and the conclusion q is false."
                },
                {
                    question: "What is the negation of the statement \"∀x, P(x)\" (for all x, P(x))?",
                    options: ["∃x, ¬P(x)", "∀x, ¬P(x)", "∃x, P(x)", "¬∃x, P(x)"],
                    answer: 0,
                    explanation: "To deny that P holds for every x, it is enough that there exists at least one x for which P is false: ∃x, ¬P(x)."
                },
                {
                    question: "According to De Morgan's laws, ¬(p ∨ q) is equivalent to:",
                    options: ["¬p ∨ ¬q", "p ∧ q", "¬p ∧ q", "¬p ∧ ¬q"],
                    answer: 3,
                    explanation: "De Morgan's law: the negation of an OR becomes an AND of the negations, ¬(p ∨ q) ≡ ¬p ∧ ¬q."
                },
                {
                    question: "What is the contrapositive of the implication p → q?",
                    options: ["q → p", "¬q → ¬p", "¬p → ¬q", "p → ¬q"],
                    answer: 1,
                    explanation: "The contrapositive of p → q is ¬q → ¬p, and it is always logically equivalent to the original implication."
                },
                {
                    question: "If |A| = 10, |B| = 7 and |A ∩ B| = 3, what is |A ∪ B|?",
                    options: ["17", "13", "14", "20"],
                    answer: 2,
                    explanation: "Inclusion–exclusion principle: |A ∪ B| = |A| + |B| − |A ∩ B| = 10 + 7 − 3 = 14."
                }
            ]
        },

        // =====================================
        // WEB DEVELOPMENT
        // =====================================

        {
            id: "web-1",
            subjectKey: "web",
            title: "HTML and CSS Basics",
            difficulty: "Easy",
            icon: "bi-code-slash",
            timeLimit: 10,
            description: "Discover the fundamentals of HTML structure, CSS selectors, the box model and layout.",
            questions: [
                {
                    question: "What does HTML stand for?",
                    options: [
                        "High Tech Modern Language",
                        "HyperText Markup Language",
                        "Hyperlinks and Text Markup Language",
                        "Home Tool Markup Language"
                    ],
                    answer: 1,
                    explanation: "HTML stands for HyperText Markup Language. It describes the structure of web pages."
                },
                {
                    question: "Which HTML element defines the most important (largest) heading?",
                    options: ["<head>", "<h6>", "<heading>", "<h1>"],
                    answer: 3,
                    explanation: "Headings go from <h1> (most important) to <h6> (least important). <head> contains page metadata, not a heading."
                },
                {
                    question: "Which attribute provides alternative text for an image?",
                    options: ["alt", "title", "src", "href"],
                    answer: 0,
                    explanation: "The alt attribute describes the image for screen readers and is displayed if the image cannot load."
                },
                {
                    question: "Which CSS property changes the color of the text?",
                    options: ["font-color", "text-color", "color", "foreground"],
                    answer: 2,
                    explanation: "The color property sets the text color, for example color: #39312D;"
                },
                {
                    question: "How do you select the element with id=\"menu\" in CSS?",
                    options: [".menu", "menu", "*menu", "#menu"],
                    answer: 3,
                    explanation: "The # symbol selects by id (#menu). The dot selects by class (.menu)."
                },
                {
                    question: "In the CSS box model, what is the order of the layers from the inside to the outside?",
                    options: [
                        "Content, padding, border, margin",
                        "Content, margin, border, padding",
                        "Padding, content, border, margin",
                        "Margin, border, padding, content"
                    ],
                    answer: 0,
                    explanation: "The content is surrounded by padding, then the border, and finally the margin."
                },
                {
                    question: "Which semantic HTML5 element should contain the main navigation links?",
                    options: ["<div>", "<nav>", "<menu-bar>", "<links>"],
                    answer: 1,
                    explanation: "<nav> is the semantic element for major navigation blocks. It helps accessibility and SEO."
                },
                {
                    question: "Which declaration turns an element into a flex container?",
                    options: ["display: block;", "display: inline;", "display: flex;", "position: flex;"],
                    answer: 2,
                    explanation: "display: flex; makes the element a flex container and its direct children become flex items."
                },
                {
                    question: "Which CSS unit is relative to the font size of the root (html) element?",
                    options: ["em", "rem", "px", "vh"],
                    answer: 1,
                    explanation: "rem means \"root em\": 1rem equals the font size of the <html> element. em is relative to the parent element."
                },
                {
                    question: "In <a href=\"page.html\">Next</a>, what does the href attribute specify?",
                    options: [
                        "The text displayed for the link",
                        "The style of the link",
                        "The title of the current page",
                        "The destination URL of the link"
                    ],
                    answer: 3,
                    explanation: "href (hypertext reference) contains the address the link points to. \"Next\" is the visible link text."
                }
            ]
        },

        {
            id: "web-2",
            subjectKey: "web",
            title: "JavaScript and DOM",
            difficulty: "Medium",
            icon: "bi-braces",
            timeLimit: 10,
            description: "Test your knowledge of JavaScript basics, types, arrays, DOM manipulation and events.",
            questions: [
                {
                    question: "Which keyword declares a block-scoped variable that cannot be reassigned?",
                    options: ["var", "let", "const", "static"],
                    answer: 2,
                    explanation: "const creates a block-scoped binding that cannot be reassigned. let can be reassigned; var is function-scoped."
                },
                {
                    question: "What is the result of the expression \"5\" + 3 in JavaScript?",
                    options: ["\"53\"", "8", "NaN", "An error"],
                    answer: 0,
                    explanation: "When one operand of + is a string, JavaScript converts the other to a string and concatenates: \"53\"."
                },
                {
                    question: "What is the result of \"5\" === 5?",
                    options: ["true", "undefined", "TypeError", "false"],
                    answer: 3,
                    explanation: "=== is strict equality: it compares value AND type. A string and a number are never strictly equal."
                },
                {
                    question: "What does typeof null return?",
                    options: ["\"null\"", "\"object\"", "\"undefined\"", "\"number\""],
                    answer: 1,
                    explanation: "typeof null returns \"object\". This is a well-known historical quirk of JavaScript."
                },
                {
                    question: "Which method returns the FIRST element that matches a CSS selector?",
                    options: [
                        "document.querySelectorAll()",
                        "document.getElementsByClassName()",
                        "document.querySelector()",
                        "document.getElement()"
                    ],
                    answer: 2,
                    explanation: "querySelector() returns the first matching element (or null). querySelectorAll() returns all matches."
                },
                {
                    question: "Which method is the recommended way to attach an event handler to an element?",
                    options: ["element.attachHandler()", "element.addEventListener()", "element.listen()", "element.onEvent()"],
                    answer: 1,
                    explanation: "addEventListener(type, callback) attaches a handler without replacing other handlers for the same event."
                },
                {
                    question: "In a form's submit handler, what does event.preventDefault() do?",
                    options: [
                        "It stops the browser from submitting the form and reloading the page",
                        "It deletes all the values of the form",
                        "It stops every other script on the page",
                        "It automatically validates the form fields"
                    ],
                    answer: 0,
                    explanation: "preventDefault() cancels the default browser action. For a form, it prevents the page reload so JavaScript can handle the data."
                },
                {
                    question: "What does [1, 2, 3].map(n => n * 2) return?",
                    options: ["6", "[1, 2, 3, 2]", "12", "[2, 4, 6]"],
                    answer: 3,
                    explanation: "map() creates a new array by applying the function to each element: [2, 4, 6]."
                },
                {
                    question: "Which property sets the text of an element safely, without interpreting HTML tags?",
                    options: ["innerHTML", "textContent", "outerHTML", "insertAdjacentHTML"],
                    answer: 1,
                    explanation: "textContent treats the value as plain text, which prevents HTML injection (XSS). innerHTML parses HTML."
                },
                {
                    question: "LocalStorage can only store strings. How do you save a JavaScript object in it?",
                    options: [
                        "localStorage.setItem(\"key\", object)",
                        "localStorage.saveObject(\"key\", object)",
                        "localStorage.setItem(\"key\", JSON.stringify(object))",
                        "localStorage.key = object.toString()"
                    ],
                    answer: 2,
                    explanation: "JSON.stringify() converts the object into a JSON string. Use JSON.parse() to turn it back into an object."
                }
            ]
        },

        // =====================================
        // ALGORITHM
        // =====================================

        {
            id: "algorithm-1",
            subjectKey: "algorithm",
            title: "Algorithm Basics",
            difficulty: "Easy",
            icon: "bi-diagram-3",
            timeLimit: 10,
            description: "Learn about variables, conditions, loops, arrays and the fundamental concepts of algorithms.",
            questions: [
                {
                    question: "Which definition best describes an algorithm?",
                    options: [
                        "A programming language used to write software",
                        "A finite sequence of well-defined steps that solves a problem",
                        "A physical component of the computer",
                        "A random set of instructions"
                    ],
                    answer: 1,
                    explanation: "An algorithm is a finite, ordered sequence of unambiguous instructions that solves a problem. It is independent of any language."
                },
                {
                    question: "After executing x ← 5 then x ← x + 3, what is the value of x?",
                    options: ["5", "3", "15", "8"],
                    answer: 3,
                    explanation: "x first receives 5. Then x + 3 = 8 is computed and stored back in x."
                },
                {
                    question: "How many times is the body of the loop \"for i from 1 to 10\" executed (bounds included)?",
                    options: ["10", "9", "11", "1"],
                    answer: 0,
                    explanation: "i takes the values 1, 2, ..., 10, which is 10 iterations."
                },
                {
                    question: "Which control structure repeats instructions as long as a condition is true?",
                    options: ["if ... else", "Assignment", "while loop", "Variable declaration"],
                    answer: 2,
                    explanation: "A while loop checks its condition before each iteration and repeats while the condition remains true."
                },
                {
                    question: "What is the result of 17 mod 5?",
                    options: ["3", "2", "5", "12"],
                    answer: 1,
                    explanation: "mod gives the remainder of the division: 17 = 3 × 5 + 2, so 17 mod 5 = 2."
                },
                {
                    question: "Consider: if (n mod 2 = 0) then write(\"even\"). What is displayed when n = 7?",
                    options: ["even", "odd", "7", "Nothing"],
                    answer: 3,
                    explanation: "7 mod 2 = 1, so the condition is false. There is no else branch, so nothing is displayed."
                },
                {
                    question: "Which sequence correctly swaps the values of variables a and b?",
                    options: [
                        "temp ← a; a ← b; b ← temp",
                        "a ← b; b ← a",
                        "b ← a; a ← b",
                        "a ← a; b ← b"
                    ],
                    answer: 0,
                    explanation: "A temporary variable is needed: otherwise the first assignment overwrites one of the values before it is copied."
                },
                {
                    question: "Which data type is the most appropriate to store the answer to a yes/no question?",
                    options: ["Integer", "Real", "Boolean", "String"],
                    answer: 2,
                    explanation: "A Boolean only has two values, true and false, which is exactly what a yes/no answer needs."
                },
                {
                    question: "Given the array T = [4, 9, 2, 7] with indexes starting at 0, what is T[2]?",
                    options: ["9", "2", "7", "4"],
                    answer: 1,
                    explanation: "T[0] = 4, T[1] = 9, T[2] = 2. Indexes start at 0, so T[2] is the third element."
                },
                {
                    question: "S ← 0; for i from 1 to 4: S ← S + i. What is the final value of S?",
                    options: ["4", "24", "9", "10"],
                    answer: 3,
                    explanation: "The loop adds 1 + 2 + 3 + 4 = 10 to S."
                }
            ]
        },

        {
            id: "algorithm-2",
            subjectKey: "algorithm",
            title: "Problem Solving",
            difficulty: "Hard",
            icon: "bi-lightning-charge",
            timeLimit: 10,
            description: "Improve your problem-solving skills with complexity, searching, sorting, recursion and data structures.",
            questions: [
                {
                    question: "What is the worst-case time complexity of a linear (sequential) search in an array of n elements?",
                    options: ["O(1)", "O(log n)", "O(n)", "O(n²)"],
                    answer: 2,
                    explanation: "In the worst case the element is last or absent, so all n elements must be checked: O(n)."
                },
                {
                    question: "What condition is required to apply binary search on an array?",
                    options: [
                        "The array must contain only integers",
                        "The array must be sorted",
                        "The array size must be even",
                        "The array must not contain duplicates"
                    ],
                    answer: 1,
                    explanation: "Binary search compares with the middle element and discards half of the array, which only works if the array is sorted."
                },
                {
                    question: "Approximately how many comparisons does binary search need in the worst case for 1,024 sorted elements?",
                    options: ["512", "1,024", "About 100", "About 11"],
                    answer: 3,
                    explanation: "Each step halves the search space: log₂(1024) = 10 halvings, so about 10 to 11 comparisons."
                },
                {
                    question: "What is the average time complexity of bubble sort?",
                    options: ["O(n²)", "O(n log n)", "O(n)", "O(log n)"],
                    answer: 0,
                    explanation: "Bubble sort uses two nested loops over the array, giving O(n²) comparisons on average and in the worst case."
                },
                {
                    question: "Which sorting algorithm uses \"divide and conquer\" and always runs in O(n log n)?",
                    options: ["Bubble sort", "Selection sort", "Merge sort", "Insertion sort"],
                    answer: 2,
                    explanation: "Merge sort splits the array in halves, sorts them recursively and merges them, guaranteeing O(n log n)."
                },
                {
                    question: "What does every correct recursive function need to stop?",
                    options: [
                        "A global variable",
                        "A base case that does not make a recursive call",
                        "A while loop",
                        "An array parameter"
                    ],
                    answer: 1,
                    explanation: "Without a base case (for example fact(0) = 1), the function would call itself forever and cause a stack overflow."
                },
                {
                    question: "With fib(0) = 0, fib(1) = 1 and fib(n) = fib(n − 1) + fib(n − 2), what is fib(6)?",
                    options: ["5", "13", "6", "8"],
                    answer: 3,
                    explanation: "The sequence is 0, 1, 1, 2, 3, 5, 8, so fib(6) = 8."
                },
                {
                    question: "Which data structure follows the LIFO (Last In, First Out) principle?",
                    options: ["Stack", "Queue", "Tree", "Graph"],
                    answer: 0,
                    explanation: "In a stack, the last element pushed is the first one popped. A queue is FIFO (First In, First Out)."
                },
                {
                    question: "r ← 1; for i from 1 to n: r ← r × i. What does this algorithm compute?",
                    options: ["The sum 1 + 2 + ... + n", "2ⁿ", "n! (n factorial)", "n²"],
                    answer: 2,
                    explanation: "r is multiplied by every integer from 1 to n, so r = 1 × 2 × ... × n = n!."
                },
                {
                    question: "Which algorithm finds the shortest paths from one vertex in a graph whose edge weights are non-negative?",
                    options: ["Binary search", "Dijkstra's algorithm", "Bubble sort", "Euclid's algorithm"],
                    answer: 1,
                    explanation: "Dijkstra's algorithm computes shortest paths from a source vertex when all edge weights are non-negative."
                }
            ]
        },

        // =====================================
        // COMPUTER ARCHITECTURE
        // =====================================

        {
            id: "architecture-1",
            subjectKey: "architecture",
            title: "Number Systems",
            difficulty: "Medium",
            icon: "bi-cpu",
            timeLimit: 10,
            description: "Practise binary, decimal, octal and hexadecimal conversions, binary addition and two's complement.",
            questions: [
                {
                    question: "What is the decimal value of the binary number 1011?",
                    options: ["9", "10", "11", "13"],
                    answer: 2,
                    explanation: "1011₂ = 1×8 + 0×4 + 1×2 + 1×1 = 8 + 2 + 1 = 11."
                },
                {
                    question: "What is 25 (decimal) written in binary?",
                    options: ["11001", "10101", "11010", "10011"],
                    answer: 0,
                    explanation: "25 = 16 + 8 + 1, so the bits for 16, 8 and 1 are set: 11001₂."
                },
                {
                    question: "What is the decimal value of the hexadecimal number 2F?",
                    options: ["45", "32", "215", "47"],
                    answer: 3,
                    explanation: "2F₁₆ = 2 × 16 + 15 = 32 + 15 = 47 (F represents 15)."
                },
                {
                    question: "What is 255 (decimal) in hexadecimal?",
                    options: ["FE", "FF", "F0", "100"],
                    answer: 1,
                    explanation: "255 = 15 × 16 + 15, and 15 is written F, so 255 = FF₁₆."
                },
                {
                    question: "How many different values can be represented with 8 bits?",
                    options: ["8", "128", "256", "255"],
                    answer: 2,
                    explanation: "n bits can represent 2ⁿ different values: 2⁸ = 256 (from 0 to 255 when unsigned)."
                },
                {
                    question: "What is the result of the binary addition 1101 + 0110?",
                    options: ["11011", "10011", "10111", "1111"],
                    answer: 1,
                    explanation: "1101₂ = 13 and 0110₂ = 6. 13 + 6 = 19, which is 10011₂."
                },
                {
                    question: "What is the decimal value of the octal number 17?",
                    options: ["15", "17", "13", "8"],
                    answer: 0,
                    explanation: "17₈ = 1 × 8 + 7 = 15."
                },
                {
                    question: "What is the 8-bit two's complement representation of −5?",
                    options: ["10000101", "11111010", "00000101", "11111011"],
                    answer: 3,
                    explanation: "5 = 00000101. Invert the bits (11111010) and add 1: 11111011."
                },
                {
                    question: "What is the binary number 1010 1100 written in hexadecimal?",
                    options: ["CA", "AC", "B4", "12C"],
                    answer: 1,
                    explanation: "Convert each group of 4 bits: 1010 = A and 1100 = C, so the result is AC₁₆."
                },
                {
                    question: "What is the range of an 8-bit signed integer in two's complement?",
                    options: ["−127 to 127", "0 to 255", "−128 to 127", "−256 to 255"],
                    answer: 2,
                    explanation: "With n bits, two's complement covers −2ⁿ⁻¹ to 2ⁿ⁻¹ − 1, so −128 to 127 for 8 bits."
                }
            ]
        },

        {
            id: "architecture-2",
            subjectKey: "architecture",
            title: "Computer Architecture Basics",
            difficulty: "Hard",
            icon: "bi-pc-display",
            timeLimit: 10,
            description: "Explore the processor, registers, the instruction cycle, memory hierarchy and buses.",
            questions: [
                {
                    question: "Which component of the CPU performs arithmetic and logical operations?",
                    options: ["The control unit", "The ALU (Arithmetic Logic Unit)", "The program counter", "The cache"],
                    answer: 1,
                    explanation: "The ALU performs operations such as addition, subtraction, AND, OR and comparisons."
                },
                {
                    question: "What does the Program Counter (PC) register contain?",
                    options: [
                        "The result of the last operation",
                        "The number of programs currently running",
                        "The address of the next instruction to execute",
                        "The clock frequency of the processor"
                    ],
                    answer: 2,
                    explanation: "The PC holds the memory address of the next instruction. It is normally incremented after each fetch."
                },
                {
                    question: "What is the correct order of the basic instruction cycle?",
                    options: [
                        "Decode → Fetch → Execute",
                        "Execute → Fetch → Decode",
                        "Fetch → Execute → Decode",
                        "Fetch → Decode → Execute"
                    ],
                    answer: 3,
                    explanation: "The CPU first fetches the instruction from memory, then decodes it, and finally executes it."
                },
                {
                    question: "Which type of storage is the fastest?",
                    options: ["CPU registers", "L2 cache", "Main memory (RAM)", "SSD"],
                    answer: 0,
                    explanation: "Registers are inside the CPU and are the fastest (and smallest) level of the memory hierarchy."
                },
                {
                    question: "What is the main characteristic of the Von Neumann architecture?",
                    options: [
                        "Instructions and data are stored in separate memories",
                        "Instructions and data share the same memory",
                        "The computer has no main memory",
                        "The processor only works with registers"
                    ],
                    answer: 1,
                    explanation: "In the Von Neumann model, programs and data share one memory and one bus. Separate memories define the Harvard architecture."
                },
                {
                    question: "What is the clock period of a processor running at 2 GHz?",
                    options: ["2 ns", "0.2 ns", "0.5 ns", "5 ns"],
                    answer: 2,
                    explanation: "Period = 1 / frequency = 1 / (2 × 10⁹ Hz) = 0.5 × 10⁻⁹ s = 0.5 ns."
                },
                {
                    question: "Which principle makes cache memory effective?",
                    options: [
                        "The principle of locality (temporal and spatial)",
                        "Data compression",
                        "Virtual addressing",
                        "Using several power supplies"
                    ],
                    answer: 0,
                    explanation: "Programs tend to reuse recent data (temporal locality) and nearby addresses (spatial locality), so a small fast cache serves most accesses."
                },
                {
                    question: "How many memory locations can a 16-bit address bus address?",
                    options: ["16", "256", "1,048,576", "65,536"],
                    answer: 3,
                    explanation: "Each address bit doubles the number of locations: 2¹⁶ = 65,536 addresses."
                },
                {
                    question: "What is the main benefit of instruction pipelining?",
                    options: [
                        "It reduces the size of each instruction",
                        "It removes the need for memory",
                        "It increases throughput by overlapping the stages of several instructions",
                        "It makes every single instruction execute faster"
                    ],
                    answer: 2,
                    explanation: "Pipelining overlaps fetch, decode and execute stages of different instructions, so more instructions finish per unit of time."
                },
                {
                    question: "Which type of memory loses its content when the power is turned off?",
                    options: ["ROM", "RAM", "SSD", "Hard disk"],
                    answer: 1,
                    explanation: "RAM is volatile memory: its content disappears without power. ROM, SSDs and hard disks are non-volatile."
                }
            ]
        }
    ];


    // ---------- Public API ----------

    function getQuiz(id) {
        const quiz = QUIZZES.find(item => item.id === id);

        if (!quiz) return null;

        return { ...quiz, subject: SUBJECTS[quiz.subjectKey].name };
    }

    function getAllQuizzes() {
        return QUIZZES.map(quiz => getQuiz(quiz.id));
    }

    window.ExamWiseQuestionBank = {
        SUBJECTS,
        getQuiz,
        getAllQuizzes,
        getSubject(key) {
            return SUBJECTS[key] || null;
        }
    };

})();

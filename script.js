document.addEventListener("DOMContentLoaded", () => {
    // 1. MODO CLARO / OSCURO
    const themeToggle = document.getElementById("theme-toggle");
    const htmlEl = document.documentElement;

    if (themeToggle) {
        themeToggle.addEventListener("click", () => {
            const currentTheme = htmlEl.getAttribute("data-theme");
            const nextTheme = currentTheme === "dark" ? "light" : "dark";
            htmlEl.setAttribute("data-theme", nextTheme);
            themeToggle.textContent = nextTheme === "dark" ? "☀️" : "🌙";
        });
    }

    // 2. MENÚ RESPONSIVE MÓVIL
    const menuToggle = document.getElementById("menu-toggle");
    const navMenu = document.getElementById("nav-menu");

    if (menuToggle && navMenu) {
        menuToggle.addEventListener("click", () => {
            navMenu.classList.toggle("active");
        });
    }

    // 3. BARRA DE PROGRESO DE LECTURA
    const progressBar = document.getElementById("progress-bar");
    if (progressBar) {
        window.addEventListener("scroll", () => {
            const scrollTop = document.documentElement.scrollTop;
            const scrollHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
            const progress = scrollHeight > 0 ? (scrollTop / scrollHeight) * 100 : 0;
            progressBar.style.width = `${progress}%`;
        });
    }

    // 4. BUSCADOR EN TIEMPO REAL DE ATAJOS DE TECLADO
    const searchInput = document.getElementById("shortcut-search");
    const tableRows = document.querySelectorAll("#shortcuts-table tbody tr");

    if (searchInput && tableRows.length > 0) {
        searchInput.addEventListener("input", (e) => {
            const term = e.target.value.toLowerCase();
            tableRows.forEach(row => {
                const text = row.textContent.toLowerCase();
                row.style.display = text.includes(term) ? "" : "none";
            });
        });
    }

    // 5. SIMULADOR 3D EN CANVAS (100% FUNCIONAL CON SLIDERS, MOUSE Y BOTÓN DE GIRO)
    const canvas = document.getElementById("blender-canvas");
    const ctx = canvas ? canvas.getContext("2d") : null;
    const ctrlX = document.getElementById("ctrl-x");
    const ctrlY = document.getElementById("ctrl-y");
    const ctrlR = document.getElementById("ctrl-r");
    const ctrlS = document.getElementById("ctrl-s");
    const simFeedback = document.getElementById("sim-feedback");
    const btnResetSim = document.getElementById("btn-reset-sim");
    const btnDemoSpin = document.getElementById("btn-demo-spin");

    const chal1 = document.getElementById("chal-1");
    const chal2 = document.getElementById("chal-2");
    const chal3 = document.getElementById("chal-3");

    let spinInterval = null;
    let isDragging = false;
    let lastMouseX = 0;

    // Vértices de un cubo 3D
    const vertices = [
        [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
        [-1, -1,  1], [1, -1,  1], [1, 1,  1], [-1, 1,  1]
    ];

    const edges = [
        [0,1], [1,2], [2,3], [3,0],
        [4,5], [5,6], [6,7], [7,4],
        [0,4], [1,5], [2,6], [3,7]
    ];

    const faces = [
        { indices: [0, 1, 2, 3], color: "rgba(234, 88, 12, 0.78)" },
        { indices: [4, 5, 6, 7], color: "rgba(249, 115, 22, 0.88)" },
        { indices: [0, 1, 5, 4], color: "rgba(194, 65, 12, 0.78)" },
        { indices: [2, 3, 7, 6], color: "rgba(251, 146, 60, 0.88)" },
        { indices: [1, 2, 6, 5], color: "rgba(234, 88, 12, 0.82)" },
        { indices: [0, 3, 7, 4], color: "rgba(154, 52, 18, 0.78)" }
    ];

    function checkChallenges(x, r, s) {
        if (chal1 && parseInt(x, 10) === 60) {
            chal1.classList.add("completed");
            chal1.innerHTML = "✅ <strong>Reto 1 completado:</strong> X = 60 px";
        }
        if (chal2 && parseInt(r, 10) === 45) {
            chal2.classList.add("completed");
            chal2.innerHTML = "✅ <strong>Reto 2 completado:</strong> Rotado a 45°";
        }
        if (chal3 && parseFloat(s).toFixed(1) === "1.4") {
            chal3.classList.add("completed");
            chal3.innerHTML = "✅ <strong>Reto 3 completado:</strong> Escala 1.4x";
        }
    }

    function draw3DCube() {
        if (!canvas || !ctx) return;

        const w = canvas.width;
        const h = canvas.height;
        ctx.clearRect(0, 0, w, h);

        // Dibujar cuadrícula estilo Blender
        ctx.strokeStyle = "rgba(255, 255, 255, 0.06)";
        ctx.lineWidth = 1;
        for (let gx = 0; gx < w; gx += 30) {
            ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
        }
        for (let gy = 0; gy < h; gy += 30) {
            ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
        }

        // Ejes X (Rojo) y Y (Verde)
        ctx.strokeStyle = "rgba(239, 68, 68, 0.55)";
        ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();

        ctx.strokeStyle = "rgba(34, 197, 94, 0.55)";
        ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.stroke();

        const posX = parseFloat(ctrlX.value);
        const posY = parseFloat(ctrlY.value);
        const rotDeg = parseFloat(ctrlR.value);
        const scale = parseFloat(ctrlS.value);

        document.getElementById("val-x").textContent = posX;
        document.getElementById("val-y").textContent = posY;
        document.getElementById("val-r").textContent = rotDeg;
        document.getElementById("val-s").textContent = scale.toFixed(1);

        if (simFeedback) {
            simFeedback.textContent = `Posición: (${posX}, ${posY}) | Rotación: ${rotDeg}° | Escala: ${scale.toFixed(1)}x`;
        }

        checkChallenges(posX, rotDeg, scale);

        // Ángulos de rotación (inclinación base + rotación del usuario)
        const angleX = 0.45;
        const angleY = (rotDeg * Math.PI) / 180 + 0.55;

        const projected = vertices.map(([vx, vy, vz]) => {
            // Rotar en Y
            let x1 = vx * Math.cos(angleY) - vz * Math.sin(angleY);
            let z1 = vx * Math.sin(angleY) + vz * Math.cos(angleY);
            // Rotar en X
            let y2 = vy * Math.cos(angleX) - z1 * Math.sin(angleX);
            let z2 = vy * Math.sin(angleX) + z1 * Math.cos(angleX);

            const fov = 320 / (4.2 + z2);
            const size = 48 * scale;
            const px = w / 2 + posX + x1 * size * (fov / 75);
            const py = h / 2 - posY + y2 * size * (fov / 75);
            return { px, py, z: z2 };
        });

        // Ordenar caras por profundidad (Painter's Algorithm)
        const sortedFaces = faces
            .map(face => {
                const avgZ = face.indices.reduce((sum, idx) => sum + projected[idx].z, 0) / 4;
                return { ...face, avgZ };
            })
            .sort((a, b) => b.avgZ - a.avgZ);

        sortedFaces.forEach(face => {
            ctx.beginPath();
            face.indices.forEach((idx, i) => {
                const p = projected[idx];
                if (i === 0) ctx.moveTo(p.px, p.py);
                else ctx.lineTo(p.px, p.py);
            });
            ctx.closePath();
            ctx.fillStyle = face.color;
            ctx.fill();
        });

        // Dibujar aristas y vértices blancos
        ctx.strokeStyle = "#fed7aa";
        ctx.lineWidth = 2;
        edges.forEach(([a, b]) => {
            ctx.beginPath();
            ctx.moveTo(projected[a].px, projected[a].py);
            ctx.lineTo(projected[b].px, projected[b].py);
            ctx.stroke();
        });

        ctx.fillStyle = "#38bdf8";
        projected.forEach(p => {
            ctx.beginPath();
            ctx.arc(p.px, p.py, 3.5, 0, Math.PI * 2);
            ctx.fill();
        });
    }

    if (canvas) {
        draw3DCube();

        [ctrlX, ctrlY, ctrlR, ctrlS].forEach(input => {
            if (input) {
                input.addEventListener("input", () => {
                    if (spinInterval) {
                        clearInterval(spinInterval);
                        spinInterval = null;
                        btnDemoSpin.textContent = "▶️ Girar Automático";
                    }
                    draw3DCube();
                });
            }
        });

        // Permitir girar arrastrando el mouse encima del cubo
        canvas.addEventListener("mousedown", (e) => {
            isDragging = true;
            lastMouseX = e.clientX;
            if (spinInterval) {
                clearInterval(spinInterval);
                spinInterval = null;
                btnDemoSpin.textContent = "▶️ Girar Automático";
            }
        });

        window.addEventListener("mousemove", (e) => {
            if (!isDragging) return;
            const deltaX = e.clientX - lastMouseX;
            lastMouseX = e.clientX;
            let newR = parseInt(ctrlR.value, 10) + Math.round(deltaX * 0.8);
            if (newR > 180) newR = -180;
            if (newR < -180) newR = 180;
            ctrlR.value = newR;
            draw3DCube();
        });

        window.addEventListener("mouseup", () => {
            isDragging = false;
        });

        btnDemoSpin.addEventListener("click", () => {
            if (spinInterval) {
                clearInterval(spinInterval);
                spinInterval = null;
                btnDemoSpin.textContent = "▶️ Girar Automático";
                return;
            }
            btnDemoSpin.textContent = "⏸️ Pausar Giro";
            spinInterval = setInterval(() => {
                let nextR = parseInt(ctrlR.value, 10) + 5;
                if (nextR > 180) nextR = -180;
                ctrlR.value = nextR;
                draw3DCube();
            }, 40);
        });

        btnResetSim.addEventListener("click", () => {
            if (spinInterval) {
                clearInterval(spinInterval);
                spinInterval = null;
                btnDemoSpin.textContent = "▶️ Girar Automático";
            }
            ctrlX.value = 0;
            ctrlY.value = 0;
            ctrlR.value = 0;
            ctrlS.value = 1;
            draw3DCube();
        });
    }

    // 6. CUESTIONARIO DE 10 PREGUNTAS SOBRE LO EXPLICADO + DESCARGA DE PDF
    const questions = [
        {
            q: "1. ¿Qué es Blender y bajo qué tipo de licencia funciona?",
            options: [
                "Un programa pago exclusivamente para edición de texto",
                "Una suite gratuita y de código abierto (Open Source) para creación y modelado 3D",
                "Una aplicación móvil que solo funciona con suscripción mensual"
            ],
            answer: 1,
            explanation: "Blender es gratuito y de código abierto bajo licencia GNU GPL."
        },
        {
            q: "2. ¿Cuál es la diferencia principal entre los motores de renderizado Eevee y Cycles en Blender?",
            options: [
                "Eevee renderiza en tiempo real de forma ultrarrápida, mientras que Cycles ofrece fotorrealismo con trazado de rayos",
                "Eevee sirve solo para audio y Cycles solo para texto",
                "No existe ninguna diferencia entre ambos motores"
            ],
            answer: 0,
            explanation: "Eevee es un motor en tiempo real y Cycles calcula la luz físicamente para mayor realismo."
        },
        {
            q: "3. ¿Cómo se llama el área principal donde observas y transformas tus objetos 3D?",
            options: [
                "Línea de Tiempo (Timeline)",
                "Vista 3D (3D Viewport)",
                "Editor de Propiedades"
            ],
            answer: 1,
            explanation: "La Vista 3D (3D Viewport) es el escenario central de trabajo."
        },
        {
            q: "4. ¿Qué acción debes realizar con el mouse para orbitar (girar la cámara) alrededor de un objeto?",
            options: [
                "Mantener presionada la rueda del mouse y moverlo",
                "Hacer triple clic izquierdo",
                "Presionar la barra espaciadora"
            ],
            answer: 0,
            explanation: "Mantener presionado el botón central (rueda) permite orbitar alrededor de la escena."
        },
        {
            q: "5. En el sistema de coordenadas de Blender, ¿qué eje (letra y color) representa la altura vertical?",
            options: [
                "Eje X (Rojo)",
                "Eje Y (Verde)",
                "Eje Z (Azul)"
            ],
            answer: 2,
            explanation: "En Blender, el eje Z (azul) indica arriba y abajo."
        },
        {
            q: "6. ¿Qué combinación de teclas abre el menú para insertar nuevas figuras primitivas (cubo, esfera, cilindro)?",
            options: [
                "Shift + A",
                "Ctrl + S",
                "Alt + X"
            ],
            answer: 0,
            explanation: "Shift + A despliega el menú Agregar (Add) en la Vista 3D."
        },
        {
            q: "7. ¿Para qué sirven las teclas G, R y S en Blender?",
            options: [
                "Guardar, Reiniciar y Salir",
                "Mover (Grab), Rotar (Rotate) y Escalar (Scale)",
                "Pintar, Borrar y Duplicar"
            ],
            answer: 1,
            explanation: "G mueve, R rota y S escala los objetos o elementos seleccionados."
        },
        {
            q: "8. ¿Qué tecla permite alternar entre el Modo Objeto y el Modo Edición?",
            options: [
                "Tecla Tab",
                "Tecla Esc",
                "Tecla Enter"
            ],
            answer: 0,
            explanation: "Tab cambia rápidamente entre Object Mode y Edit Mode."
        },
        {
            q: "9. En Modo Edición, ¿cuáles son los tres componentes básicos que forman una malla 3D?",
            options: [
                "Vértices, aristas y caras",
                "Capas, píxeles y filtros",
                "Luces, cámaras y sombras"
            ],
            answer: 0,
            explanation: "Toda malla 3D está compuesta por vértices (1), aristas (2) y caras (3)."
        },
        {
            q: "10. En el tutorial de la taza, ¿qué herramienta se utiliza después de Insertar cara (I) para hundir el interior del cilindro?",
            options: [
                "Extruir (Tecla E)",
                "Eliminar (Tecla X)",
                "Biselar (Ctrl + B)"
            ],
            answer: 0,
            explanation: "La extrusión (tecla E) proyecta la cara seleccionada hacia adentro o hacia afuera."
        }
    ];

    const quizContainer = document.getElementById("quiz-questions-container");
    const quizForm = document.getElementById("quiz-form");
    const quizResult = document.getElementById("quiz-result");
    const resultSummary = document.getElementById("result-summary");
    const btnResetQuiz = document.getElementById("btn-reset-quiz");
    const btnDownloadPdf = document.getElementById("btn-download-pdf");

    let lastAttemptData = null;

    function renderQuiz() {
        if (!quizContainer) return;
        quizContainer.innerHTML = "";

        questions.forEach((item, index) => {
            const qDiv = document.createElement("div");
            qDiv.className = "question-block";
            qDiv.id = `q-block-${index}`;

            let optionsHtml = "";
            item.options.forEach((opt, optIndex) => {
                optionsHtml += `
                    <label class="option-label">
                        <input type="radio" name="question-${index}" value="${optIndex}">
                        ${opt}
                    </label>
                `;
            });

            qDiv.innerHTML = `
                <div class="question-title">${item.q}</div>
                ${optionsHtml}
                <div class="feedback-text" id="feedback-${index}"></div>
            `;
            quizContainer.appendChild(qDiv);
        });
    }

    renderQuiz();

    if (quizForm) {
        quizForm.addEventListener("submit", (e) => {
            e.preventDefault();

            const studentName = document.getElementById("student-name").value.trim();
            const studentCourse = document.getElementById("student-course").value.trim();

            if (!studentName || !studentCourse) {
                alert("Por favor escribe tu Nombre y Curso antes de calificar.");
                return;
            }

            for (let i = 0; i < questions.length; i++) {
                const selected = document.querySelector(`input[name="question-${i}"]:checked`);
                if (!selected) {
                    alert(`Por favor responde la pregunta ${i + 1} antes de finalizar.`);
                    document.getElementById(`q-block-${i}`).scrollIntoView({ behavior: "smooth", block: "center" });
                    return;
                }
            }

            let score = 0;
            const details = [];

            questions.forEach((item, i) => {
                const selected = parseInt(document.querySelector(`input[name="question-${i}"]:checked`).value, 10);
                const block = document.getElementById(`q-block-${i}`);
                const feedback = document.getElementById(`feedback-${i}`);
                const isCorrect = selected === item.answer;

                block.classList.remove("correct", "incorrect");

                if (isCorrect) {
                    score++;
                    block.classList.add("correct");
                    feedback.style.color = "var(--success)";
                    feedback.textContent = `✔ ¡Correcto! ${item.explanation}`;
                } else {
                    block.classList.add("incorrect");
                    feedback.style.color = "var(--danger)";
                    feedback.textContent = `✘ Incorrecto. ${item.explanation}`;
                }

                details.push({
                    question: item.q,
                    chosen: item.options[selected],
                    correctAnswer: item.options[item.answer],
                    isCorrect: isCorrect
                });
            });

            let message = "";
            if (score >= 9) {
                message = "Excelente. Dominas los fundamentos de Blender.";
            } else if (score >= 7) {
                message = "Muy bien. Has comprendido los principales conceptos.";
            } else if (score >= 5) {
                message = "Debes reforzar algunos contenidos.";
            } else {
                message = "Revisa los contenidos y vuelve a intentarlo.";
            }

            lastAttemptData = {
                name: studentName,
                course: studentCourse,
                score: score,
                total: questions.length,
                message: message,
                date: new Date().toLocaleString("es-EC"),
                details: details
            };

            resultSummary.innerHTML = `
                <h3>Estudiante: ${studentName} — Curso: ${studentCourse}</h3>
                <h2 style="color: var(--accent); margin: 0.6rem 0;">Calificación Final: ${score} / 10 puntos</h2>
                <p style="font-size: 1.08rem;">${message}</p>
            `;
            quizResult.classList.remove("hidden");
            quizResult.scrollIntoView({ behavior: "smooth" });
        });
    }

    // BOTÓN HACER PDF
    if (btnDownloadPdf) {
        btnDownloadPdf.addEventListener("click", () => {
            if (!lastAttemptData) {
                alert("Primero debes finalizar y calificar el cuestionario.");
                return;
            }

            if (!window.jspdf) {
                alert("No se pudo cargar el generador de PDF. Revisa tu conexión a internet.");
                return;
            }

            const { jsPDF } = window.jspdf;
            const doc = new jsPDF();

            doc.setFillColor(15, 23, 42);
            doc.rect(0, 0, 210, 34, "F");

            doc.setTextColor(249, 115, 22);
            doc.setFontSize(18);
            doc.setFont("helvetica", "bold");
            doc.text("BlenderLab 3D - Certificado de Evaluación", 14, 16);

            doc.setTextColor(241, 245, 249);
            doc.setFontSize(10);
            doc.setFont("helvetica", "normal");
            doc.text("Dibujo Técnico | Introducción y Fundamentos de Blender", 14, 25);

            doc.setTextColor(15, 23, 42);
            doc.setFontSize(12);
            doc.setFont("helvetica", "bold");
            doc.text(`Estudiante: ${lastAttemptData.name}`, 14, 46);
            doc.text(`Curso: ${lastAttemptData.course}`, 14, 54);
            doc.text(`Fecha: ${lastAttemptData.date}`, 14, 62);

            doc.setFillColor(241, 245, 249);
            doc.roundedRect(14, 68, 182, 22, 3, 3, "F");
            doc.setTextColor(234, 88, 12);
            doc.setFontSize(14);
            doc.text(`Calificación Obtenida: ${lastAttemptData.score} / ${lastAttemptData.total} puntos`, 20, 77);

            doc.setTextColor(30, 41, 59);
            doc.setFontSize(10);
            doc.setFont("helvetica", "normal");
            doc.text(`Resultado: ${lastAttemptData.message}`, 20, 85);

            let yPos = 100;
            doc.setFontSize(11);
            doc.setFont("helvetica", "bold");
            doc.text("Detalle de respuestas:", 14, yPos);
            yPos += 8;

            lastAttemptData.details.forEach((item) => {
                if (yPos > 270) {
                    doc.addPage();
                    yPos = 20;
                }

                doc.setFontSize(9.5);
                doc.setFont("helvetica", "bold");
                doc.setTextColor(15, 23, 42);
                const qLines = doc.splitTextToSize(item.question, 180);
                doc.text(qLines, 14, yPos);
                yPos += qLines.length * 4.5;

                doc.setFont("helvetica", "normal");
                if (item.isCorrect) {
                    doc.setTextColor(22, 163, 74);
                    doc.text(`Respuesta: ${item.chosen} (CORRECTA)`, 18, yPos);
                    yPos += 7;
                } else {
                    doc.setTextColor(220, 38, 38);
                    doc.text(`Tu respuesta: ${item.chosen} (INCORRECTA)`, 18, yPos);
                    yPos += 4.5;
                    doc.setTextColor(71, 85, 105);
                    doc.text(`Respuesta correcta: ${item.correctAnswer}`, 18, yPos);
                    yPos += 7;
                }
            });

            const safeName = lastAttemptData.name.replace(/\s+/g, "_");
            doc.save(`Evaluacion_Blender_${safeName}.pdf`);
        });
    }

    if (btnResetQuiz) {
        btnResetQuiz.addEventListener("click", () => {
            quizForm.reset();
            quizResult.classList.add("hidden");
            lastAttemptData = null;
            renderQuiz();
        });
    }
});
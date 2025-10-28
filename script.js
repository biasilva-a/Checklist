document.addEventListener('DOMContentLoaded', () => {

    const isTarefasPage = document.querySelector('body.pagina-tarefas');
    const isNotasPage = document.querySelector('body.pagina-notas');

    const calendarMonthYear = document.getElementById('MesAno');
    const calendarTable = document.getElementById('calendar');
    const prevMonthBtn = document.getElementById('AntMes');
    const nextMonthBtn = document.getElementById('ProxMes');
    const tarefasBtn = document.querySelector('.Botoes .tarefas');
    const notasBtn = document.querySelector('.Botoes .notas1');

    // --- ESTADO DO APLICATIVO ---
    let allTasks = {}; // Armazena todas as tarefas
    let allNotes = {}; // Armazena todas as notas
    let selectedDate = new Date();
    let calendarViewDate = new Date();

    // --- SELETORES DA PÁGINA DE TAREFAS (tarefas.html) ---
    let headerDateString, taskCounter, addTaskForm, taskInput, taskAddBtn, taskList;
    if (isTarefasPage) {
        headerDateString = document.querySelector('.data');
        taskCounter = document.querySelector('.status');
        addTaskForm = document.querySelector('.add-tarefa');
        taskInput = addTaskForm.querySelector('input[type="text"]');
        taskAddBtn = addTaskForm.querySelector('.add-btn');
        taskList = document.querySelector('.lista-tarefas');
    }

    // --- SELETORES DA PÁGINA DE NOTAS (telanotas.html) ---
    let notesHeaderDate, notesTextarea;
    if (isNotasPage) {
        notesHeaderDate = document.querySelector('.nota-area .date');
        notesTextarea = document.querySelector('.nota-area textarea');
    }

    // --- CARREGAR DADOS ---
    loadTasks();
    loadNotes();

    // --- INICIALIZAÇÃO ---
    selectedDate.setHours(0, 0, 0, 0);
    calendarViewDate.setHours(0, 0, 0, 0);

    // Renderiza o conteúdo da página ativa
    if (isTarefasPage) {
        updateTaskHeader(selectedDate);
        renderTasks(selectedDate);
    }
    if (isNotasPage) {
        updateNoteHeader(selectedDate);
        renderNote(selectedDate);
    }
    // Renderiza o calendário (sempre)
    renderCalendar(calendarViewDate);

    // --- OUVINTES DE EVENTOS (EVENT LISTENERS) ---

    // Navegação entre páginas
    if (tarefasBtn) {
        tarefasBtn.addEventListener('click', () => {
            // Link para sua página de tarefas
            window.location.href = 'tarefas.html'; 
        });
    }
    if (notasBtn) {
        notasBtn.addEventListener('click', () => {
             // !!! CORREÇÃO AQUI !!!
             // Link para sua página de notas
            window.location.href = 'telanotas.html';
        });
    }

    // Calendário (Compartilhado)
    if (prevMonthBtn) {
        prevMonthBtn.addEventListener('click', () => {
            calendarViewDate.setMonth(calendarViewDate.getMonth() - 1);
            renderCalendar(calendarViewDate);
        });
    }

    if (nextMonthBtn) {
        nextMonthBtn.addEventListener('click', () => {
            calendarViewDate.setMonth(calendarViewDate.getMonth() + 1);
            renderCalendar(calendarViewDate);
        });
    }

    if (calendarTable) {
        calendarTable.addEventListener('click', (e) => {
            const dayElement = e.target.closest('td');

            if (dayElement && !dayElement.classList.contains('inactive')) {
                const dateString = dayElement.dataset.date;
                const [year, month, day] = dateString.split('-').map(Number);
                selectedDate = new Date(year, month - 1, day);

                // Atualiza a visualização da página ativa
                if (isTarefasPage) {
                    updateTaskHeader(selectedDate);
                    renderTasks(selectedDate);
                }
                if (isNotasPage) {
                    updateNoteHeader(selectedDate);
                    renderNote(selectedDate);
                }
                
                // Atualiza o calendário (para marcar o dia 'active')
                renderCalendar(calendarViewDate);
            }
        });
    }

    // --- OUVINTES (Página de Tarefas) ---
    if (isTarefasPage) {
        taskAddBtn.addEventListener('click', handleAddTask);
        addTaskForm.addEventListener('submit', handleAddTask);

        taskList.addEventListener('click', (e) => {
            // Marcar/Desmarcar tarefa
            if (e.target.type === 'checkbox') {
                const taskDiv = e.target.closest('.tarefa');
                const taskId = taskDiv.dataset.taskId;
                toggleTask(taskId, selectedDate);
                taskDiv.classList.toggle('concluida', e.target.checked);
                saveTasks();
                updateTaskCounter(selectedDate);
            }
            // Excluir tarefa
            if (e.target.classList.contains('delete-btn')) {
                const taskDiv = e.target.closest('.tarefa');
                const taskId = taskDiv.dataset.taskId;
                deleteTask(taskId, selectedDate);
                renderTasks(selectedDate);
                saveTasks();
            }
        });
    }
    
    // --- OUVINTES (Página de Notas) ---
    if (isNotasPage) {
        // Salva a nota automaticamente enquanto você digita
        notesTextarea.addEventListener('input', () => {
            saveNote(notesTextarea.value, selectedDate);
        });
    }

    // --- FUNÇÕES DE TAREFAS ---

    function handleAddTask(e) {
        e.preventDefault();
        const taskText = taskInput.value.trim();
        if (taskText === "") return;
        addTask(taskText, selectedDate);
        taskInput.value = '';
        renderTasks(selectedDate);
        saveTasks();
    }

    function updateTaskHeader(date) {
        let dateText = date.toLocaleDateString('pt-BR', {
            weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
        });
        headerDateString.textContent = dateText.charAt(0).toUpperCase() + dateText.slice(1);
        
        const h2 = document.querySelector('section.tarefas h2');
        h2.textContent = isToday(date) ? "Tarefas de hoje" : "Tarefas";
    }

    function renderTasks(date) {
        const dateKey = formatDateKey(date); 
        const tasksForDay = allTasks[dateKey] || [];
        taskList.innerHTML = '';

        if (tasksForDay.length === 0) {
            taskList.innerHTML = '<p class="no-tasks" style="text-align: center; color: #022f33;">Nenhuma tarefa para este dia.</p>';
        } else {
            tasksForDay.forEach(task => {
                const taskItem = document.createElement('div');
                taskItem.classList.add('tarefa');
                if (task.completed) taskItem.classList.add('concluida');
                taskItem.dataset.taskId = task.id;
                const uniqueId = task.id;
                
                taskItem.innerHTML = `
                    <input type="checkbox" id="${uniqueId}" ${task.completed ? 'checked' : ''}>
                    <label for="${uniqueId}">${escapeHTML(task.text)}</label>
                    <button class="delete-btn" aria-label="Excluir tarefa">×</button>
                `;
                taskList.appendChild(taskItem);
            });
        }
        updateTaskCounter(date);
    }

    function updateTaskCounter(date) {
        const dateKey = formatDateKey(date);
        const tasks = allTasks[dateKey] || [];
        const totalTasks = tasks.length;
        const completedTasks = tasks.filter(task => task.completed).length;
        taskCounter.textContent = `${completedTasks} de ${totalTasks} Concluídas`;
    }

    function addTask(text, date) {
        const dateKey = formatDateKey(date);
        if (!allTasks[dateKey]) allTasks[dateKey] = [];
        const newTask = { id: `task-${Date.now()}`, text: text, completed: false };
        allTasks[dateKey].push(newTask);
    }

    function toggleTask(taskId, date) {
        const dateKey = formatDateKey(date);
        const task = allTasks[dateKey]?.find(t => t.id === taskId);
        if (task) task.completed = !task.completed;
    }

    function deleteTask(taskId, date) {
        const dateKey = formatDateKey(date);
        if (allTasks[dateKey]) {
            allTasks[dateKey] = allTasks[dateKey].filter(t => t.id !== taskId);
        }
    }

    // --- FUNÇÕES DE NOTAS ---

    function updateNoteHeader(date) {
        let dateText = date.toLocaleDateString('pt-BR', {
            weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
        });
        notesHeaderDate.textContent = dateText.charAt(0).toUpperCase() + dateText.slice(1);
        
        const h2 = document.querySelector('section.nota-area h2');
        h2.textContent = isToday(date) ? "Notas de hoje" : "Notas";
    }

    function renderNote(date) {
        const dateKey = formatDateKey(date);
        const noteText = allNotes[dateKey] || ''; 
        notesTextarea.value = noteText;
    }

    function saveNote(text, date) {
        const dateKey = formatDateKey(date);
        allNotes[dateKey] = text; 
        saveNotes(); 
    }

    // --- FUNÇÃO COMPARTILHADA (Calendário) ---

    function renderCalendar(date) {
        const year = date.getFullYear();
        const month = date.getMonth();

        let monthYearText = date.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
        calendarMonthYear.textContent = monthYearText.charAt(0).toUpperCase() + monthYearText.slice(1);

        let tbody = calendarTable.querySelector('tbody');
        if (tbody) tbody.remove();
        tbody = document.createElement('tbody');
        calendarTable.appendChild(tbody);

        const firstDayOfMonth = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        let day = 1;
        let daysInPrevMonth = new Date(year, month, 0).getDate();

        for (let i = 0; i < 6; i++) {
            const row = document.createElement('tr');
            for (let j = 0; j < 7; j++) {
                const cell = document.createElement('td');
                if (i === 0 && j < firstDayOfMonth) {
                    cell.textContent = daysInPrevMonth - firstDayOfMonth + j + 1;
                    cell.classList.add('inactive');
                } else if (day > daysInMonth) {
                    cell.textContent = day - daysInMonth;
                    cell.classList.add('inactive');
                    day++;
                } else {
                    const dayDate = new Date(year, month, day);
                    const dateKey = formatDateKey(dayDate);
                    cell.textContent = day;
                    cell.dataset.date = dateKey;

                    if (dateKey === formatDateKey(selectedDate)) {
                        cell.classList.add('active');
                    }
                    if (isToday(dayDate)) {
                        cell.classList.add('today');
                    }
                    day++;
                }
                row.appendChild(cell);
            }
            tbody.appendChild(row);
        }
    }

    // --- PERSISTÊNCIA (LocalStorage) ---

    function saveTasks() {
        localStorage.setItem('todoAppTasks', JSON.stringify(allTasks));
    }

    function loadTasks() {
        allTasks = JSON.parse(localStorage.getItem('todoAppTasks')) || {};
    }

    function saveNotes() {
        localStorage.setItem('todoAppNotes', JSON.stringify(allNotes));
    }

    function loadNotes() {
        allNotes = JSON.parse(localStorage.getItem('todoAppNotes')) || {};
    }

    // --- FUNÇÕES UTILITÁRIAS (Helpers) ---

    function formatDateKey(date) {
        const year = date.getFullYear();
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const day = date.getDate().toString().padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    function isToday(date) {
        const today = new Date();
        return date.getFullYear() === today.getFullYear() &&
               date.getMonth() === today.getMonth() &&
               date.getDate() === today.getDate();
    }
    
    function escapeHTML(str) {
        return str.replace(/[&<>"']/g, match => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[match]));
    }
});
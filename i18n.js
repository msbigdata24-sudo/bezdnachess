/* Bezdna i18n: Russian source strings → English. Switch reloads the page. */
(function () {
  const KEY = 'bezdna_lang_v1';
  const EN = {
    // levels
    'НОВИЧОК': 'BEGINNER',
    'ЛЮБИТЕЛЬ': 'AMATEUR',
    '4 РАЗРЯД': 'CLUB',
    '3 РАЗРЯД': 'UPPER CLUB',
    '2 РАЗРЯД': 'ADVANCED',
    '1 РАЗРЯД': 'EXPERT',
    'КМС': 'CAND. MASTER',
    'МС': 'MASTER',
    'ГРОССМЕЙСТЕР': 'GRANDMASTER',
    'БОГ': 'GOD',
    'КМС·МС·ГМ·БОГ': 'CAND·M·GM·GOD',

    // pieces
    'ПЕШКА': 'PAWN', 'пешка': 'pawn', 'пешку': 'pawn', 'Пешка': 'Pawn',
    'КОНЬ': 'KNIGHT', 'конь': 'knight', 'коня': 'knight', 'Конь': 'Knight',
    'СЛОН': 'BISHOP', 'слон': 'bishop', 'слона': 'bishop', 'Слон': 'Bishop',
    'ЛАДЬЯ': 'ROOK', 'ладья': 'rook', 'ладью': 'rook', 'Ладья': 'Rook',
    'ФЕРЗЬ': 'QUEEN', 'ферзь': 'queen', 'ферзя': 'queen', 'Ферзь': 'Queen',
    'КОРОЛЬ': 'KING', 'король': 'king', 'короля': 'king',
    '♟ ПЕШКА': '♟ PAWN', '♞ КОНЬ': '♞ KNIGHT', '♝ СЛОН': '♝ BISHOP',
    '♜ ЛАДЬЯ': '♜ ROOK', '♛ ФЕРЗЬ': '♛ QUEEN', '♚ КОРОЛЬ': '♚ KING',
    'фигура': 'piece', 'фигуру': 'piece',

    // colors
    'БЕЛЫЕ': 'WHITE', 'БЕЛЫМ': 'WHITE', 'белые': 'white', 'белый': 'white', 'белая': 'white', 'белую': 'white', 'белого': 'white',
    'ЧЁРНЫЕ': 'BLACK', 'ЧЁРНЫМ': 'BLACK', 'чёрные': 'black', 'чёрный': 'black', 'чёрная': 'black', 'чёрную': 'black', 'чёрного': 'black',
    'БЕЛЫЕ:': 'WHITE:', 'ЧЁРНЫЕ:': 'BLACK:',
    'черные': 'black',

    // menu
    'БЕЗДНА': 'BEZDNA',
    'БЕЗДНА // МЕНЮ': 'BEZDNA // MENU',
    'Трёхмерные шахматы': 'Three-dimensional chess',
    'Правила': 'Rules',
    'Как ходить': 'How pieces move',
    'Куб 8×8×8': 'Cube 8×8×8',
    'Задачи': 'Puzzles',
    '📜 ПРАВИЛА': '📜 RULES',
    '♞ КАК ХОДИТЬ': '♞ HOW PIECES MOVE',
    '⬛ КУБ 8×8×8': '⬛ CUBE 8×8×8',
    '♟ ЗАДАЧИ ТЕКСТОМ': '♟ PUZZLES IN TEXT',
    'Бездна — трехмерные шахматы на кубе 8×8×8. Играть онлайн бесплатно, без рекламы.':
      'Bezdna — three-dimensional chess on an 8×8×8 cube. Play online free, no ads.',
    '🎮 ГЛАВНАЯ': '🎮 HOME',
    '📖 ОБУЧЕНИЕ': '📖 LEARN',
    '📖 Обучение': '📖 Learn',
    '❓ ДЕМО': '❓ DEMO',
    '❓ ДЕМО — начни с этого': '❓ DEMO — start here',
    'Рокировка: нажмите жёлтый или зелёный шар у короля — король и ладья ходят вместе.':
      'Castling: tap the yellow or green orb by the king — king and rook move together.',
    'Первую игру лучше начать с Демо': 'Start your first game in Demo',
    'В Демо видно оси, запись хода, отмену, жёлтый пунктир взятия пешкой и превращение пешки на краю. Полная партия — после этого.':
      'Demo shows axes, move log, undo, yellow dashed pawn captures and pawn promotion on the edge. Play a full game after that.',
    'Понятно': 'Got it',
    'Открыть Демо': 'Open Demo',
    'ПРЕВРАЩЕНИЕ ПЕШКИ': 'PAWN PROMOTION',
    'Пешка дошла до края куба. Выберите фигуру: ферзь, ладья, слон или конь.':
      'The pawn reached the edge of the cube. Choose a piece: queen, rook, bishop or knight.',
    'Пешка превратилась. Запись обновлена. «Отменить ход» вернёт пешку.':
      'Pawn promoted. The log is updated. Undo will bring the pawn back.',
    'Превращение отменено. Пешка снова на старой клетке.':
      'Promotion cancelled. The pawn is back on the old square.',
    'Первую игру лучше начать с Демо: меню ☰ → «Демо — начни с этого».':
      'Start your first game in Demo: menu ☰ → “Demo — start here”.',
    'Нажмите фигуру. Зелёные шары — куда она ходит. Потом нажмите шар. Красное кольцо и жёлтый пунктир — взятие пешкой. На 8-й линии пешка превращается — выберите фигуру.':
      'Tap a piece. Green orbs are its moves. Then tap an orb. A red ring and yellow dashes mean a pawn capture. On the 8th line the pawn promotes — pick a piece.',
    'Шары на месте. Зелёный — обычный ход. Красное кольцо и жёлтый пунктир — взятие. Нажмите шар или кольцо.':
      'Moves are ready. Green — normal move. A red ring and yellow dashes — capture. Tap an orb or a ring.',
    'Красное кольцо и жёлтый пунктир — взятие. Зелёный шар — обычный ход. На 8-й линии откроется выбор фигуры.':
      'A red ring and yellow dashes — capture. Green orb — normal move. On the 8th line you will choose a piece.',
    'Нажмите фигуру. Зелёные шары — куда она ходит. Потом нажмите шар. Красный шар и жёлтый пунктир — взятие пешкой. На 8-й линии пешка превращается — выберите фигуру.':
      'Tap a piece. Green orbs are its moves. Then tap an orb. Red orb and yellow dashes mean a pawn capture. On the 8th line the pawn promotes — pick a piece.',
    'Шары на месте. Зелёный — обычный ход. Красный шар и жёлтый пунктир — взятие. Нажмите шар.':
      'Orbs are ready. Green — normal move. Red orb and yellow dashes — capture. Tap an orb.',
    'Красный шар и жёлтый пунктир — взятие. Зелёный шар — обычный ход. На 8-й линии откроется выбор фигуры.':
      'Red orb and yellow dashes — capture. Green orb — normal move. On the 8th line you will choose a piece.',
    '🧩 ЗАДАЧИ': '🧩 QUESTS',
    '🧩 Задачи': '🧩 Quests',
    'ℹ️ О ПРОЕКТЕ': 'ℹ️ ABOUT',
    '⭐ РЕЙТИНГ И ЗВАНИЯ': '⭐ RATING & TITLES',
    '🏆 ТУРНИР': '🏆 TOURNAMENT',
    '💬 ОТЗЫВ': '💬 FEEDBACK',
    '🌐 СЕТЕВАЯ ИГРА': '🌐 ONLINE PLAY',
    '💎 ПОДПИСКА': '💎 SUBSCRIPTION',
    '❤️ ПОДДЕРЖАТЬ ПРОЕКТ': '❤️ SUPPORT THE PROJECT',
    '🎁 ПОДАРИТЬ': '🎁 GIFT',
    '❌ КРЕСТИКИ-НОЛИКИ': '❌ TIC-TAC-TOE',
    '🚢 МОРСКОЙ БОЙ': '🚢 BATTLESHIP',
    'Открыть/закрыть меню': 'Open/close menu',
    '👤 ИГРОК': '👤 PLAYER',
    'ИГРОК': 'PLAYER',
    'Гость': 'Guest',
    'Инстаграм': 'Instagram',

    // game controls
    '🔄 НОВАЯ ПАРТИЯ': '🔄 NEW GAME',
    '↩️ ОТМЕНИТЬ': '↩️ UNDO',
    'Отмена хода': 'Undo',
    'Отмены': 'Undos',
    'Отмены:': 'Undos:',
    '↩️ ОТМЕНИТЬ ХОД': '↩️ UNDO MOVE',
    '🔦 ПОДСВЕТИТЬ': '🔦 HIGHLIGHT',
    '▶️ ПРОДОЛЖИТЬ': '▶️ CONTINUE',
    '⋯ ЕЩЁ': '⋯ MORE',
    '💾 СОХРАНИТЬ PGN': '💾 SAVE PGN',
    '📄 СОХРАНИТЬ TXT': '📄 SAVE TXT',
    '🎥 ЗАПИСЬ ВИДЕО': '🎥 RECORD VIDEO',
    '⏱️ 5 СЕК КЛИП': '⏱️ 5 SEC CLIP',
    '🧭 КРАТКАЯ СПРАВКА': '🧭 QUICK TIP',
    '🚪 ВХОД В КУБ': '🚪 ENTER THE CUBE',
    '○ ПАНЕЛЬ': '○ PANEL',
    '✖ ПАНЕЛЬ': '✖ PANEL',
    '📜 ХОДЫ': '📜 MOVES',
    '⚔️ ТРОФЕИ': '⚔️ TROPHIES',
    '🏆 РАЗРЯД AI': '🏆 AI LEVEL',
    '🔒 ПРЕМИУМ': '🔒 PREMIUM',
    '💎 ОТКРЫТЬ': '💎 UNLOCK',
    'ЕЩЁ 4 УРОВНЯ В ПОДПИСКЕ': '4 MORE LEVELS IN SUBSCRIPTION',
    'Открыть подписку': 'Open subscription',
    'Свернуть историю': 'Collapse history',
    'Развернуть историю': 'Expand history',
    'Показать/скрыть правую панель': 'Show/hide right panel',
    'Отменить ход. Только против компьютера.': 'Undo move. AI games only.',
    'Отменить последний ход': 'Undo last move',
    'Очистить историю ходов': 'Clear move history',
    'Сохранить историю в формате PGN': 'Save history as PGN',
    'Сохранить историю в TXT': 'Save history as TXT',
    'Законченную партию сайт кладёт в архив без почты и ника. PGN можно скачать себе.':
      'A finished game goes into the archive without email or nickname. You can still download the PGN.',
    'Нужна запись партии? Скачайте PGN или TXT — в аккаунте архива нет.':
      'Need a game record? Download PGN or TXT — there is no archive in the account.',
    'Нужна запись партии? Скачайте PGN до новой игры — в аккаунте архива нет.':
      'Need a game record? Download PGN before a new game — there is no archive in the account.',
    'В сетевой партии откат нельзя': 'No undo in online games',
    'Откат только в партии с компьютером': 'Undo only vs computer',

    // status
    '⚪ ХОД БЕЛЫХ': '⚪ WHITE TO MOVE',
    '⚫ ХОД ЧЁРНЫХ': '⚫ BLACK TO MOVE',
    '⚠️ ШАХ! ⚠️': '⚠️ CHECK! ⚠️',
    '🎯 КЛИК ПО ФИГУРЕ → ЗЕЛЁНЫЙ ШАР ХОДА ИЛИ КОЛЬЦО ВЗЯТИЯ': '🎯 CLICK A PIECE → GREEN MOVE ORB OR CAPTURE RING',
    '🎯 КЛИК ПО ФИГУРЕ → ЗЕЛЁНЫЕ/КРАСНЫЕ ШАРЫ → КЛИК ПО ШАРУ': '🎯 CLICK A PIECE → GREEN/RED ORBS → CLICK AN ORB',
    'Выбрана': 'Selected',
    'Выбран': 'Selected',
    'белая': 'white',
    'белый': 'white',
    'чёрная': 'black',
    'чёрный': 'black',
    '🤖 AI: ЧЁРНЫЕ (ЖДЁТ ХОДА)': '🤖 AI: BLACK (WAITING)',
    '🔄 ПКМ + DRAG: КАМЕРА': '🔄 RMB + DRAG: CAMERA',
    '🖱️ ЛКМ + DRAG: ВРАЩЕНИЕ': '🖱️ LMB + DRAG: ROTATE',
    'ХОД ОТМЕНЁН': 'MOVE UNDONE',
    'МАТ!': 'CHECKMATE!',
    'НИЧЬЯ': 'DRAW',
    'НИЧЬЯ!': 'DRAW!',
    'ПОБЕДА!': 'VICTORY!',
    'ПОРАЖЕНИЕ!': 'DEFEAT!',
    'ПОБЕДИЛИ БЕЛЫЕ': 'WHITE WINS',
    'ВЗЯЛ': 'TOOK',
    'Подсветка': 'Highlight',

    // intro
    'ВХОД': 'ENTER',
    '[ ДА ]': '[ YES ]',
    '[ НЕТ ]': '[ NO ]',
    'НАЖМИТЕ ПРОБЕЛ ИЛИ КЛИКНИТЕ ЧТОБЫ ПРОПУСТИТЬ': 'PRESS SPACE OR CLICK TO SKIP',
    'СИСТЕМА: Инициализация модуля БЕЗДНА...\nЗагрузка пространственных координат...\nГотово.': 'SYSTEM: Initializing BEZDNA module...\nLoading spatial coordinates...\nReady.',
    'ВЫ ГОТОВЫ ВОЙТИ В БЕЗДНУ И СЫГРАТЬ С НЕЙ ПАРТИЮ?': 'ARE YOU READY TO ENTER BEZDNA AND PLAY A GAME?',
    'ВЫ СДЕЛАЛИ ВЫБОР.\nВРАТА ОТКРЫТЫ.': 'YOU MADE YOUR CHOICE.\nTHE GATES ARE OPEN.',
    'ДОСТУП ЗАПРЕЩЁН.\nСистема завершает сеанс...': 'ACCESS DENIED.\nEnding session...',

    // onboarding / space intro
    'Быстрый старт (30 сек)': 'Quick start (30 sec)',
    'Пропустить': 'Skip',
    'Повторить': 'Again',
    'Вход в куб': 'Enter the cube',
    'Сразу к партии': 'Skip to game',
    'К партии': 'To the game',
    '1/3: выберите фигуру.': '1/3: select a piece.',
    '2/3: выберите доступный ход.': '2/3: pick a legal move.',
    '3/3: сделайте ещё один ход.': '3/3: make one more move.',

    // promotion / result
    'ВЫБЕРИТЕ ФИГУРУ': 'CHOOSE A PIECE',
    'НАЖМИТЕ ФИГУРУ': 'TAP A PIECE',
    'ФЕРЗЬ | НАЖМИТЕ ФИГУРУ': 'QUEEN | TAP A PIECE',
    '📣 ПОДЕЛИТЬСЯ': '📣 SHARE',
    '👁 ПОСМОТРЕТЬ ДОСКУ': '👁 REVIEW BOARD',
    '↩ К РЕЗУЛЬТАТУ': '↩ BACK TO RESULT',
    'Отправить друзьям или опубликовать': 'Share with friends or post',
    'КУДА ОТПРАВИТЬ': 'WHERE TO SEND',
    'WhatsApp, Telegram, Threads и MAX откроются с текстом. Instagram и YouTube сами текст не подставляют — сайт его скопирует, вставь сам.': 'WhatsApp, Telegram, Threads and MAX open with the text. Instagram and YouTube do not take the text themselves — the site copies it, paste it yourself.',
    'СКОПИРОВАТЬ ТЕКСТ': 'COPY TEXT',
    'Открываю WhatsApp. Выбери, кому отправить.': 'Opening WhatsApp. Choose who to send it to.',
    'Открываю Telegram. Выбери чат.': 'Opening Telegram. Choose a chat.',
    'Открываю Threads. Текст поста уже подставлен.': 'Opening Threads. The post text is already filled in.',
    'Открываю MAX. На компьютере этот шаг у MAX ещё в доработке: если окно не открылось, скопируй текст.': 'Opening MAX. On a computer this MAX step is still unfinished: if the window did not open, copy the text.',
    'Текст скопирован. ': 'Text copied. ',
    ' сам текст с сайта не принимает — вставь его в пост или описание.': ' does not take text from the site — paste it into a post or description.',
    'Скопируй текст кнопкой ниже и вставь его в ': 'Copy the text with the button below and paste it into ',
    'Текст скопирован. Можно вставить куда угодно.': 'Text copied. You can paste it anywhere.',
    'ПАТ!<br>Ничья': 'STALEMATE!<br>Draw',
    '🌌 ПАТ! НИЧЬЯ! 🌌': '🌌 STALEMATE! DRAW! 🌌',
    'НИЧЬЯ: позиция повторилась три раза': 'DRAW: the position repeated three times',
    'Повтор позиции в партии с AI': 'Repetition draw vs AI',
    'НИЧЬЯ!<br>Позиция повторилась три раза': 'DRAW!<br>The position repeated three times',

    // subscription / donate / gift
    '💎 ПРЕМИУМ ПОДПИСКА': '💎 PREMIUM SUBSCRIPTION',
    'Доступно сейчас:': 'Available now:',
    'Подписка открывает:': 'The subscription unlocks:',
    'Сейчас открыто:': 'Open now:',
    'Планируется (roadmap):': 'Planned (roadmap):',
    'Планируется:': 'Planned:',
    '• Уровни AI: КМС, МС, ГРОССМЕЙСТЕР, БОГ': '• AI levels: candidate master, master, grandmaster, god',
    '• Вход в турниры Бездны': '• Entry to Bezdna tournaments',
    '• Приоритетный доступ к новым тестовым функциям': '• Priority access to new test features',
    '• Сезонные турниры с таблицей на сайте': '• Seasonal tournaments with a table on the site',
    '10 000 ₽ / ГОД': '10,000 ₽ / YEAR',
    'КУПИТЬ': 'BUY',
    'ОТМЕНА': 'CANCEL',
    'ОТКРЫТЬ ТУРНИР': 'OPEN TOURNAMENT',
    'ЗАКРЫТЬ': 'CLOSE',
    'Что получаю сразу?': 'What do I get right away?',
    'Как долго?': 'How long?',
    'Турнир без подписки?': 'Tournament without a subscription?',
    'Когда сеть?': 'When is online play?',
    'Сеть?': 'Online play?',
    '— Игра с человеком открыта без подписки. Подписка нужна для сильных уровней компьютера и для турнира.':
      '— Playing a person is open without a subscription. A subscription is for the stronger computer levels and the tournament.',
    '— Сильные уровни AI и право играть в турнире. Таблицу турнира можно смотреть без оплаты.':
      '— Strong AI levels and the right to play in the tournament. You can view the tournament table without paying.',
    '— Смотреть можно. Играть — нет. Нужна живая годовая подписка.':
      '— You can watch. You cannot play. You need a live yearly subscription.',
    '🎁 ПОДАРИТЬ ПОДПИСКУ': '🎁 GIFT A SUBSCRIPTION',
    'ФУНКЦИЯ ПОДАРКОВ ВРЕМЕННО ОТКЛЮЧЕНА.<br>\n      ПОДКЛЮЧИМ ПОСЛЕ ИНТЕГРАЦИИ ОФИЦИАЛЬНОГО ПЛАТЕЖНОГО СЕРВИСА.': 'GIFTING IS TEMPORARILY DISABLED.<br>\n      WE WILL ENABLE IT AFTER THE PAYMENT SERVICE IS CONNECTED.',
    'Подписка на год (10 000 ₽) для друга.<br>\n      Оплатите — получите ссылку. Друг откроет её, и подписка включится у него на устройстве.':
      'A one-year subscription (10,000 ₽) for a friend.<br>\n      The friend link appears only after successful payment.',
    'Подписка на год (10 000 ₽) для друга.<br>\n      Ссылка для друга появится только после успешной оплаты. Пока не оплатили — подарок не активен.':
      'A one-year subscription (10,000 ₽) for a friend.<br>\n      The friend link appears only after successful payment. Until then the gift is inactive.',
    'Подписка на год (10 000 ₽) для друга.': 'A one-year subscription (10,000 ₽) for a friend.',
    'Оплатите — получите ссылку. Друг откроет её, и подписка включится у него на устройстве.':
      'Pay — get a link. Your friend opens it, and the subscription unlocks on their device.',
    'Ссылка для друга появится только после успешной оплаты. Пока не оплатили — подарок не активен.':
      'The friend link appears only after successful payment. Until then the gift is inactive.',
    'ОПЛАТИТЬ И ПОДАРИТЬ': 'PAY & GIFT',
    'СКОПИРОВАТЬ ССЫЛКУ': 'COPY LINK',
    'НИКНЕЙМ ДРУГА': "FRIEND'S NICKNAME",
    'НИКНЕЙМ': 'NICKNAME',
    'СКОРО ДОСТУПНО': 'COMING SOON',
    '❤️ ПОДДЕРЖАТЬ ПРОЕКТ': '❤️ SUPPORT THE PROJECT',
    'Игра бесплатная. Поддержка проекта — 1000 ₽.<br>\n      Разовый платёж, без подписки и без автосписания.': 'The game is free. Support the project — 1000 ₽.<br>\n      One-time payment, no subscription, no auto-renewal.',
    'Игра бесплатная. Поддержка проекта — 1000 ₽.': 'The game is free. Support the project — 1000 ₽.',
    'Разовый платёж, без подписки и без автосписания.': 'One-time payment, no subscription, no auto-renewal.',
    'ОПЛАТИТЬ 1000 ₽': 'PAY 1000 ₽',

    // network
    '🌐 СЕТЕВАЯ ИГРА': '🌐 ONLINE PLAY',
    '🔐 АККАУНТ ИГРОКА': '🔐 PLAYER ACCOUNT',
    'ЗАРЕГИСТРИРОВАТЬСЯ': 'SIGN UP',
    'ВОЙТИ': 'LOG IN',
    'ВЫЙТИ': 'LOG OUT',
    'ВЫСЛАТЬ ССЫЛКУ': 'RESEND LINK',
    '▶ ИГРАТЬ': '▶ PLAY',
    'ИГРАТЬ': 'PLAY',
    'ОТКАЗАТЬСЯ': 'DECLINE',
    'ПАРТИЯ НАЙДЕНА': 'MATCH FOUND',
    'Ищут соперника': 'Looking for a game',
    'Свернуть': 'Collapse',
    'Соперник': 'Opponent',
    'Пока тихо. Можно написать сопернику.': 'No messages yet. You can write to your opponent.',
    'Написать сопернику': 'Write to opponent',
    'Сообщение': 'Message',
    'Отправить': 'Send',
    'Сообщение не ушло. Подождите пару секунд.': 'Message was not sent. Wait a couple of seconds.',
    'Партия уже закончена.': 'The game is already over.',
    'Развернуть': 'Expand',
    'Чтобы откликнуться и начать растить рейтинг, откройте «Сетевая игра» и нажмите «Искать свободного соперника».': 'To answer and start raising your rating, open Online Play and press Find an opponent.',
    'Открыть сетевую игру': 'Open online play',
    'Счётчик поиска появится после обновления сервера. Пока откройте «Сетевая игра».': 'The search count appears after the server update. For now, open Online Play.',
    'Сейчас никто не ищет соперника. Можно встать в поиск самому: откройте «Сетевая игра» и нажмите «Искать свободного соперника».': 'Nobody is looking for a game right now. You can start the search yourself: open Online Play and press Find an opponent.',
    'Сейчас 1 игрок ищет соперника. Чтобы откликнуться и начать растить рейтинг, откройте «Сетевая игра» и нажмите «Искать свободного соперника».': '1 player is looking for a game. To answer and start raising your rating, open Online Play and press Find an opponent.',
    'Сейчас игроки ищут соперника. Чтобы откликнуться и начать растить рейтинг, откройте «Сетевая игра» и нажмите «Искать свободного соперника».': 'Players are looking for a game. To answer and start raising your rating, open Online Play and press Find an opponent.',
    'Бездна: партия найдена': 'Bezdna: match found',
    'Соперник найден. Откройте вкладку и нажмите «Играть».': 'An opponent was found. Open the tab and press Play.',
    'ВАШИ ФИГУРЫ: БЕЛЫЕ': 'YOUR PIECES: WHITE',
    'ВАШИ ФИГУРЫ: ЧЁРНЫЕ': 'YOUR PIECES: BLACK',
    'Вы отказались от партии.': 'You declined the game.',
    'ПРЕДЛОЖИТЬ НИЧЬЮ': 'OFFER A DRAW',
    'НИЧЬЯ ПРЕДЛОЖЕНА': 'DRAW OFFERED',
    'СДАТЬСЯ': 'RESIGN',
    'Принять': 'Accept',
    'Отклонить': 'Decline',
    'Точно сдаться?': 'Resign for sure?',
    'Соперник предлагает ничью.': 'The opponent offers a draw.',
    'Ничья предложена. Ждём ответа соперника.': 'Draw offered. Waiting for the opponent.',
    'Соперник отклонил ничью.': 'The opponent declined the draw.',
    'Ничью можно снова предложить после хода соперника.': 'You can offer a draw again after the opponent moves.',
    'Соперники согласились на ничью.': 'The players agreed to a draw.',
    'НИЧЬЯ!<br>Соперники согласились на ничью': 'DRAW!<br>The players agreed to a draw',
    'В рейтинге это пол-очка.': 'In the rating this is half a point.',
    'Соперник сдался.': 'The opponent resigned.',
    'Вы сдались.': 'You resigned.',
    'ПОБЕДА!<br>Соперник сдался': 'VICTORY!<br>The opponent resigned',
    'ПОРАЖЕНИЕ!<br>Вы сдались': 'DEFEAT!<br>You resigned',
    'Партия с человеком ещё не идёт.': 'A game against a person is not in progress.',
    'Отказ отправлен.': 'Decline sent.',
    'Сервер ещё не принял отказ.': 'The server has not accepted the decline yet.',
    'Соперник отказался от партии.': 'The opponent declined the game.',
    '⛔ ОТМЕНИТЬ ПОИСК': '⛔ CANCEL SEARCH',
    '📨 ПРИГЛАСИТЬ ПО НИКУ': '📨 INVITE BY NICK',
    '🎮 ИСКАТЬ СВОБОДНОГО СОПЕРНИКА': '🎮 FIND AN OPPONENT',
    '🟢 Онлайн игроки': '🟢 Online players',
    'Список загружается...': 'Loading list...',
    'Пока никого онлайн.': 'Nobody online yet.',
    'Поиск не запущен.': 'Search is not running.',
    'Поиск остановлен.': 'Search stopped.',
    'Поиск уже идет...': 'Search already running...',
    'Входим...': 'Signing in...',
    'EMAIL': 'EMAIL',
    'НИК ДЛЯ РЕГИСТРАЦИИ': 'NICKNAME FOR SIGN-UP',
    'ПАРОЛЬ ОТ 8 СИМВОЛОВ': 'PASSWORD (8+ CHARS)',
    'ПАРОЛЬ ДЛЯ ВХОДА': 'LOGIN PASSWORD',
    'КОНТАКТ (TELEGRAM ИЛИ EMAIL)': 'CONTACT (TELEGRAM OR EMAIL)',
    'НИК СОПЕРНИКА ДЛЯ ПРИГЛАШЕНИЯ': "OPPONENT'S NICKNAME",
    'Некорректный email.': 'Invalid email.',
    'Этот ник уже занят.': 'This nickname is taken.',
    'Неверный email или пароль.': 'Wrong email or password.',
    'Заполните email и пароль.': 'Enter email and password.',
    'Укажите ник и контакт.': 'Enter nickname and contact.',
    'Сетевая игра онлайн': 'Online multiplayer',
    'Ошибка:': 'Error:',
    'не указан': 'not set',
    'пригласить': 'invite',
    '(рейтинговая)': '(rated)',
    '(без рейтинга)': '(unrated)',
    'партий(и) осталось': 'games left',
    '🧪 КАЛИБРОВКА:': '🧪 CALIBRATION:',
    'ВАШ ТЕКУЩИЙ РЕЙТИНГ:': 'YOUR CURRENT RATING:',
    '🏆 ЛУЧШИЙ РЕЙТИНГ:': '🏆 PEAK RATING:',
    'СЛЕДУЮЩЕЕ ЗВАНИЕ:': 'NEXT TITLE:',
    '📊 ПОСЛЕДНЕЕ ИЗМЕНЕНИЕ:': '📊 LAST CHANGE:',

    // rating titles
    'ТЬМА': 'DARKNESS',
    'СУМЕРКИ': 'TWILIGHT',
    'ПОЛУМРАК': 'DUSK',
    'СВЕТ': 'LIGHT',
    'СТРАННИК': 'WANDERER',
    'МАСТЕР': 'MASTER',
    'ХРАНИТЕЛЬ': 'KEEPER',
    'АРХИТЕКТОР': 'ARCHITECT',
    'ВЛАСТЕЛИН': 'OVERLORD',
    '0-799 — 🌑 ТЬМА': '0-799 — 🌑 DARKNESS',
    '800-999 — 🌒 СУМЕРКИ': '800-999 — 🌒 TWILIGHT',
    '1000-1199 — 🌓 ПОЛУМРАК': '1000-1199 — 🌓 DUSK',
    '1200-1399 — 🌕 СВЕТ': '1200-1399 — 🌕 LIGHT',
    '1400-1599 — 🚶 СТРАННИК': '1400-1599 — 🚶 WANDERER',
    '1600-1799 — ⚔️ МАСТЕР': '1600-1799 — ⚔️ MASTER',
    '1800-1999 — 🛡️ ХРАНИТЕЛЬ': '1800-1999 — 🛡️ KEEPER',
    '2000-2199 — 🜁 АРХИТЕКТОР': '2000-2199 — 🜁 ARCHITECT',
    '2200-2399 — 👑 ВЛАСТЕЛИН': '2200-2399 — 👑 OVERLORD',
    '2400+ — 🕳️ БЕЗДНА': '2400+ — 🕳️ BEZDNA',
    'СУМЕРКИ (800)': 'TWILIGHT (800)',
    'ПОЛУМРАК (1000)': 'DUSK (1000)',
    'СВЕТ (1200)': 'LIGHT (1200)',
    'СТРАННИК (1400)': 'WANDERER (1400)',
    'МАСТЕР (1600)': 'MASTER (1600)',
    'ХРАНИТЕЛЬ (1800)': 'KEEPER (1800)',
    'АРХИТЕКТОР (2000)': 'ARCHITECT (2000)',
    'ВЛАСТЕЛИН (2200)': 'OVERLORD (2200)',
    'БЕЗДНА (2400)': 'BEZDNA (2400)',

    // tutorial arena
    'ЗАПИСЬ ХОДА': 'MOVE LOG',
    'Кто, откуда и куда. x — кого взяли.': 'Who, from, to. x — what was captured.',
    'Пока пусто. После хода запись появится здесь.': 'Empty for now. After a move, the line appears here.',
    'Левая кнопка мыши крутит куб. Колесо приближает.': 'Left mouse button rotates the cube. Wheel zooms.',
    'Палец крутит куб. Два пальца приближают.': 'One finger rotates the cube. Two fingers zoom.',
    'СВЕРНУТЬ ПОДСКАЗКИ': 'HIDE HINTS',
    'ПОДСКАЗКИ': 'HINTS',
    'Нажмите фигуру. Потом зелёный шар — это ход.': 'Click a piece. Then a green orb — that is the move.',
    '🔄 СБРОС': '🔄 RESET',
    '✖ ВЫХОД': '✖ EXIT',
    'Вернуть фигуру и убрать последнюю строку': 'Put the piece back and remove the last line',
    'Ход отменён. Фигура снова на старой клетке, запись убрана. Можно ходить заново: фигура, потом шар.': 'Move undone. Piece back on the old square, log line removed. Try again: piece, then orb.',

    // learning page
    'Быстрый старт за 60 секунд': 'Quick start in 60 seconds',
    'Прогресс: 0/5': 'Progress: 0/5',
    '1) Цель партии': '1) Goal of the game',
    '2) Как сделать первый ход': '2) How to make the first move',
    '3) Как пишется клетка': '3) How a square is written',
    '4) Камера': '4) Camera',
    '5) Закрепление': '5) Practice',
    '✅ ПОНЯТНО': '✅ GOT IT',
    '▶ ПРОВЕРИТЬ В ПАРТИИ': '▶ TRY IN A GAME',
    '▶ Проверить в партии': '▶ Try in a game',
    '🎮 СЫГРАТЬ С AI': '🎮 PLAY VS AI',
    '← ВЕРНУТЬСЯ К ИГРЕ': '← BACK TO GAME',
    '❓ ОТКРЫТЬ ДЕМО': '❓ OPEN DEMO',
    'Прогресс миссий: 0/5': 'Quest progress: 0/5',
    '✅ Выполнено': '✅ Done',
    'Миссия 1: быстрый мат-сетап': 'Quest 1: quick mate setup',
    'Миссия 2: контроль осей': 'Quest 2: control the axes',
    'Миссия 3: диагонали в объеме': 'Quest 3: diagonals in space',
    'Миссия 4: не зевнуть мат': 'Quest 4: do not hang mate',
    'Миссия 5: дебют без перегруза': 'Quest 5: opening without overload',
    'Соберите матовую сеть из двух сильных фигур и короля поддержки.':
      'Build a mating net with two strong pieces and a supporting king.',
    'Удерживайте линии X/Y/Z, не зацикливайтесь только на одной плоскости.':
      'Hold the X/Y/Z lines; do not get stuck on only one plane.',
    'Потренируйте длинные диагонали на разных уровнях.':
      'Practice long diagonals across different levels.',
    'Перед ходом проверяйте отходы короля соперника и свои уязвимые клетки.':
      'Before you move, check the opponent king’s escapes and your weak squares.',
    'Развивайте разные фигуры, а не одну и ту же подряд.':
      'Develop different pieces, not the same one over and over.',
    '5 коротких миссий. Отмечайте прогресс и сразу проверяйте идею в партии.': '5 short quests. Mark progress and try the idea in a game right away.',

    // feedback
    '💬 ОТЗЫВ / БАГ-РЕПОРТ (БЕТА)': '💬 FEEDBACK / BUG REPORT (BETA)',
    '🐞 БАГ': '🐞 BUG',
    '💡 ИДЕЯ': '💡 IDEA',
    '⚖️ БАЛАНС/AI': '⚖️ BALANCE/AI',
    '✉️ ДРУГОЕ': '✉️ OTHER',
    'ОТПРАВИТЬ': 'SEND',
    'Отправляем отзыв...': 'Sending feedback...',
    'Добавьте описание проблемы.': 'Please describe the issue.',
    'Сообщение:': 'Message:',
    'Контакт (email / tg, не обязательно)': 'Contact (email / tg, optional)',
    'Опишите, что случилось: шаги, что ожидали, что получилось, устройство/браузер': 'Describe what happened: steps, what you expected, what you got, device/browser',

    // video
    '🔴 ИДЁТ ЗАПИСЬ ВИДЕО!': '🔴 RECORDING!',
    '⏹️ ОСТАНОВИТЬ (🔴 REC)': '⏹️ STOP (🔴 REC)',
    'Видео сохранено': 'Video saved',
    '✅ Видео сохранено!': '✅ Video saved!',
    'Ошибка записи:': 'Recording error:',

    // misc common dynamics
    'на': 'to',
    'с': 'from',
    'Действует до': 'Valid until',
    'Игра против AI': 'Play vs AI',
    'Кооператив против AI': 'Co-op vs AI',
    'Морской бой в Бездне': 'Battleship in Bezdna',
    'Крестики-нолики в Бездне': 'Tic-tac-toe in Bezdna',
    'БЕЗДНА — 3D шахматы': 'BEZDNA — 3D chess',
    'Three.js не загружен.': 'Three.js failed to load.',
    'Неизвестный': 'Unknown',
    'Игрок_Бездны': 'Bezdna_Player',
    'ВЫ ВОШЛИ КАК': 'YOU ARE SIGNED IN AS',
    '© 2026 Иван Савельев. Все права защищены.': '© 2026 Ivan Savelyev. All rights reserved.',
    '- пишите что нужно улучшить.': '- tell us what to improve.',
    'Инстаграм @vibekobo - пишите что нужно улучшить.': 'Instagram @vibekobo — tell us what to improve.',

    // auto-added missing strings
    'Ошибка: ': 'Error: ',
    'Действует до ': 'Valid until ',
    ' (рейтинговая)': ' (rated)',
    'Ошибка записи: ': 'Recording error: ',
    ' (без рейтинга)': ' (unrated)',
    'Регистрируем аккаунт...': 'Creating account...',
    '🟢 Сервер сети подключен.': '🟢 Network server connected.',
    '❌ Приглашение отклонено.': '❌ Invite declined.',
    'ПРИНЯТЬ': 'ACCEPT',
    'ОТКЛОНИТЬ': 'DECLINE',
    'Приглашение истекло. Отправьте ещё раз.': 'The invite expired. Send it again.',
    'Вас пригласили в партию. Нажмите ПРИНЯТЬ или ОТКЛОНИТЬ.': 'You were invited to a game. Press ACCEPT or DECLINE.',
    'Игрок приглашает вас в сетевую партию:': 'A player invites you to a network game:',
    'Приглашение больше не действует.': 'This invite is no longer active.',
    'Инвайт-текст скопирован.': 'Invite text copied.',
    '↩️ Это уже начало партии.': '↩️ This is already the start of the game.',
    'Скопируй текст вручную:\n\n': 'Copy the text manually:\n\n',
    '3/3: подтвердите первый ход.': '3/3: confirm the first move.',
    'МАКСИМАЛЬНОЕ ЗВАНИЕ ДОСТИГНУТО': 'MAX TITLE REACHED',
    '🔎 Ищем свободного соперника...': '🔎 Looking for a free opponent...',
    'Этот email уже зарегистрирован.': 'This email is already registered.',
    'Сначала дождитесь подбора матча.': 'Wait for matchmaking to finish first.',
    'Введите email и пароль для входа.': 'Enter email and password to sign in.',
    'Отправляем ссылку подтверждения...': 'Sending confirmation link...',
    '✅ Вход выполнен. Email подтвержден.': '✅ Signed in. Email verified.',
    'Укажите email, куда выслать ссылку.': 'Enter the email for the confirmation link.',
    'Ошибка: 3D сцена не инициализирована': 'Error: 3D scene is not initialized',
    '✅ Ссылка отправлена. Проверьте почту.': '✅ Link sent. Check your email.',
    'Ник должен быть не короче 2 символов.': 'Nickname must be at least 2 characters.',
    'Укажите ник соперника для приглашения.': 'Enter the opponent nickname to invite.',
    '✅ Вы в списке раннего доступа. Спасибо!': '✅ You are on the early-access list. Thanks!',
    '❌ Игрок с таким ником не найден онлайн.': '❌ No online player with that nickname.',
    'В сетевой партии ходы откатывать нельзя.': 'You cannot undo moves in an online game.',
    'Пароль должен быть не короче 8 символов.': 'Password must be at least 8 characters.',
    'Вход в куб открывается до сетевой партии.': 'Enter the cube opens before an online game.',
    '🌐 СЕТЕВАЯ ИГРА: ВЫ БЕЛЫЕ, ВАШ ПЕРВЫЙ ХОД.': '🌐 ONLINE: YOU ARE WHITE, YOUR MOVE FIRST.',
    'Ссылка подтверждения устарела или неверна.': 'Confirmation link expired or is invalid.',
    '⚠ Ход с патом отменён. Выберите другой ход.': '⚠ Stalemate move cancelled. Choose another move.',
    '⚠ Ход с патом отменён. Выберите другой шар.': '⚠ Stalemate move cancelled. Choose another orb.',
    'ℹ️ Подсветка: сначала сделайте хотя бы 1 ход': 'ℹ️ Highlight: make at least 1 move first',
    'Вы вышли из аккаунта. Можно играть как гость.': 'You signed out. You can play as a guest.',
    'Слишком много попыток. Подождите и попробуйте снова.': 'Too many attempts. Wait and try again.',
    'Отправляем ссылку для нового пароля...': 'Sending a link for a new password...',
    'Если такой email есть, ссылка для нового пароля уже отправлена.': 'If that email exists, a password link has been sent.',
    'Введите новый пароль, не короче 8 символов.': 'Enter a new password, at least 8 characters.',
    '✅ Пароль обновлён. Вы вошли в аккаунт.': '✅ Password updated. You are signed in.',
    '❌ Ход соперника не прошел локальную проверку.': '❌ Opponent move failed local validation.',
    '🌐 СЕТЕВАЯ ИГРА: ВЫ ЧЕРНЫЕ, ОЖИДАЙТЕ ХОД БЕЛЫХ.': '🌐 ONLINE: YOU ARE BLACK, WAIT FOR WHITE.',
    'Заполните ник, email и пароль для регистрации.': 'Fill in nickname, email and password to sign up.',
    '✅ Текст скопирован — вставь в чат или соцсеть!': '✅ Text copied — paste it into a chat or social post!',
    '⚠ Этот ход ведёт к ПАТУ (ничья). Выполнить его?': '⚠ This move leads to STALEMATE (draw). Play it anyway?',
    '🌐 Ход соперника. Подождите, пока придет его ход.': "🌐 Opponent's turn. Wait for their move.",
    '. Потом вернётся разряд, который был до покупки.': '. Then the AI level returns to what it was before purchase.',
    ' Потом вернётся разряд, который был до покупки.': ' Then the AI level returns to what it was before purchase.',
    '🔴 ЗАПИСЬ АКТИВНА... Нажмите кнопку для остановки.': '🔴 RECORDING... Press the button to stop.',
    '✅ Ваше приглашение принято. Подключаем к партии...': '✅ Your invite was accepted. Joining the game...',
    '❌ Не найдена фигура соперника для применения хода.': '❌ Opponent piece not found to apply the move.',
    '⚠️ Соединение потеряно. Пытаемся переподключиться...': '⚠️ Connection lost. Trying to reconnect...',
    'Связь у соперника пропала. Ждём возвращения до 3 минут.': 'The opponent lost connection. Waiting up to 3 minutes.',
    'Связь восстановлена. Партия продолжается.': 'Connection restored. The game continues.',
    'Соперник не вернулся за 3 минуты. Партия остановлена без рейтинга.': 'The opponent did not return within 3 minutes. The game was stopped without rating.',
    '✅ Email подтвержден. Можно играть рейтинговые партии.': '✅ Email verified. You can play rated games.',
    '✅ Аккаунт создан. Проверьте почту и подтвердите email.': '✅ Account created. Check email and confirm it.',
    'Аккаунт создан. Письмо не ушло. Попробуйте «Выслать ссылку снова» чуть позже.': 'Account created. The email did not go out. Try “Send the link again” a bit later.',
    'Письмо не ушло. Попробуйте ещё раз чуть позже.': 'The email did not go out. Try again a bit later.',
    'Проверьте почту. Если адрес свободен, придёт ссылка подтверждения. Если аккаунт уже есть, придёт другое письмо.': 'Check your email. If the address is free, a confirmation link will arrive. If the account already exists, a different letter will arrive.',
    'Если такой email есть и ещё не подтверждён, ссылка отправлена. Проверьте почту.': 'If that email exists and is not confirmed yet, a link has been sent. Check your email.',
    'Без автосписания: год от оплаты, потом прежняя сила AI.': 'No auto-renewal: one year from payment, then previous AI strength.',
    'Опишите баг или идею. Это отправится разработчику на почту.': 'Describe a bug or idea. It will be emailed to the developer.',
    'Для бага опишите шаги воспроизведения (хотя бы 20 символов).': 'For a bug, describe the steps to reproduce (at least 20 characters).',
    'Пока пусто. После хода будет видно, кто откуда пошёл и куда.': 'Empty for now. After a move you will see who went from where to where.',
    'Подключаемся к серверу... нажмите еще раз через 1-2 секунды.': 'Connecting to server... press again in 1-2 seconds.',
    '✅ Вход выполнен. Подтвердите email для рейтингового подбора.': '✅ Signed in. Confirm email for rated matchmaking.',
    'Так нельзя. Король встанет под удар. Выберите другую клетку.': 'Not allowed. The king would be in check. Choose another square.',
    'Подключаемся к серверу... попробуйте снова через 1-2 секунды.': 'Connecting to server... try again in 1-2 seconds.',
    'Откроется оплата 10 000 ₽. На этом устройстве подписка включена до ': 'Payment of 10,000 ₽ will open. On this device the subscription is on until ',
    'Откат ходов — только в партии с компьютером, чтобы разобрать позицию.': 'Undo is only vs the computer, so you can review the position.',
    'Отменять пока нечего. Сначала ход: нажмите фигуру, потом зелёный шар.': 'Nothing to undo yet. First make a move: click a piece, then a green orb.',
    'Введите ник получателя. После подключения платежей отправка заработает.': 'Enter the recipient nickname. Sending will work after payments are connected.',
    'Под удар ходить нельзя: король останется под боем. Такие клетки не загораются.': 'You cannot move into check: the king would stay under attack. Those squares do not light up.',
    '↩️ Ход отменён. Ещё «Отменить» — раньше. «Продолжить» — играть с этой позиции.': '↩️ Move undone. Undo again — earlier. Continue — play from this position.',
    'Пока работает только заглушка: подарок будет доступен после подключения платежей.': 'Stub only for now: gifting will work after payments are connected.',
    'Я записался в ранний доступ сетевой игры БЕЗДНА 3D. Залетай тоже: https://bezdnachess.com/': 'I joined early access for BEZDNA 3D online play. Join too: https://bezdnachess.com/',
    'Шары на месте. Нажмите зелёный шар — фигура пойдёт туда. Красный шар — она возьмёт чужую фигуру.': 'Orbs are ready. Click a green orb — the piece moves there. A red orb — it captures.',
    'Шаг 1 из 3. Найди клетку 2e2. Белая цифра 2 — этаж, жёлтая буква e, зелёная цифра 2. Клетка светится. Кликни по ней.': 'Step 1 of 3. Find square 2e2. White digit 2 is the level, yellow letter e, green side digit 2. The square glows. Click it.',
    'Готово. Ты нашёл клетку, сходил пешкой и поднял ладью на другой этаж. Дальше полная партия: все фигуры на своих местах.': 'Done. You found the square, moved a pawn and lifted a rook to another level. Next is a full game: all pieces in place.',
    'Шаг 3 из 3. Ладья на 2e2. Эти шары ведут на другой этаж: буква e и зелёная 2 те же, меняется только белая цифра. Кликни шар.': 'Step 3 of 3. Rook on 2e2. These orbs go to another level: letter e and green 2 stay, only the white digit changes. Click an orb.',
    'Нажмите фигуру. Зелёные шары — куда она ходит. Потом нажмите шар. Красный шар — взятие. Белая цифра у куба — этаж, жёлтая буква и зелёная цифра — как на главной.': 'Click a piece. Green orbs show where it can go. Then click an orb. Red orb — capture. White digit on the cube is the level; yellow letter and green digit match the main board.',
    'Шаг 2 из 3. Пешка на 1e1. Зелёные шары — её ходы: вверх на другой этаж, вглубь к чёрным или сразу в обе стороны. Ближний шар — один шаг, дальний — два. Кликни один шар.': 'Step 2 of 3. Pawn on 1e1. Green orbs are its moves: up a level, deeper toward Black, or both. Near orb — one step, far orb — two. Click one orb.',
    'Ход отменён. Фигура снова на старой клетке, запись убрана. Можно ходить заново: фигура, потом шар.': 'Move undone. Piece back on the old square, log line removed. Try again: piece, then orb.',

    // language toggle
    '🌐 EN': '🌐 RU',
    'Language': 'Language',

    // template fragments
    'ДУМАЕТ...': 'THINKING...',
    'Компьютер думает': 'Computer is thinking',
    'Соперник думает': 'Opponent is thinking',
    'ШАХ': 'CHECK',
    'Пат в партии с AI': 'Stalemate vs AI',
    'Прогресс:': 'Progress:',
    'Прогресс миссий:': 'Quest progress:',
    'Уровень AI:': 'AI level:',
    'Уровень': 'Level',
    'доступен только по подписке!': 'is available with a subscription only!',
    'Доступный максимум без подписки:': 'Max without subscription:',
    'ошибка сети': 'network error',
    'ПОДТВЕРЖДЕН': 'VERIFIED',
    'НЕ ПОДТВЕРЖДЕН': 'NOT VERIFIED',
    'сервер не ответил': 'server did not respond',
  };

  // Longer learning / about / network paragraphs
  Object.assign(EN, {
    'Поставьте мат королю соперника. В 3D у короля больше путей отхода, поэтому контролируйте несколько уровней сразу.':
      'Checkmate the opponent’s king. In 3D the king has more escape routes, so control several levels at once.',
    'Выберите фигуру → выберите зелёный шар. Демо с осями, записью хода и отменой — в левом меню, сразу после «Обучение».':
      'Select a piece → select a green orb. Demo with axes, move log and undo is in the left menu, right after Learn.',
    'Первую игру лучше начать с Демо (меню ☰ → «Демо — начни с этого»). Там оси, запись, отмена, жёлтый пунктир взятия и выбор фигуры при превращении пешки. В партии: фигура → зелёный шар.':
      'Start your first game in Demo (menu ☰ → “Demo — start here”). It has axes, move log, undo, yellow capture dashes and pawn promotion choice. In a real game: piece → green orb.',
    'Сначала этаж (белая цифра), потом жёлтая буква у белых, потом зелёная цифра сбоку. Клетка короля на старте: 1e1, ферзя — 1d1.':
      'First the level (white digit), then the yellow letter from White’s side, then the green side digit. King starts on 1e1, queen on 1d1.',
    'ЛКМ+drag — вращение, ПКМ+drag — камера, колесо — зум.':
      'LMB+drag — rotate, RMB+drag — camera, wheel — zoom.',
    'Сыграйте короткую партию с AI и сделайте минимум 5 ходов.':
      'Play a short game vs AI and make at least 5 moves.',
    'СЕТЕВОЙ РЕЖИМ УЖЕ ДОСТУПЕН: ИЩИТЕ СВОБОДНОГО СОПЕРНИКА ИЛИ ПРИГЛАСИТЕ ПО НИКУ.<br>\n      ПОЛЕ КОНТАКТА НИЖЕ — ДЛЯ НОВОСТЕЙ О ТУРНИРАХ И РЕЙТИНГОВЫХ СЕЗОНАХ.':
      'ONLINE MODE IS AVAILABLE: FIND A FREE OPPONENT OR INVITE BY NICKNAME.<br>\n      THE CONTACT FIELD BELOW IS FOR TOURNAMENT AND RATING-SEASON NEWS.',
    'МОЖНО ИГРАТЬ ГОСТЕМ, НО ДЛЯ ЗАКРЕПЛЕННОГО НИКА И РЕЙТИНГА ЛУЧШЕ ЗАРЕГИСТРИРОВАТЬСЯ.':
      'YOU CAN PLAY AS A GUEST, BUT FOR A FIXED NICKNAME AND RATING IT IS BETTER TO SIGN UP.',
    'МОЖНО ИГРАТЬ ГОСТЕМ И ЗВАТЬ ДРУГА ПО НИКУ. РЕЙТИНГ — ТОЛЬКО С АККАУНТОМ.':
      'YOU CAN PLAY AS A GUEST AND INVITE A FRIEND BY NICKNAME. RATING NEEDS AN ACCOUNT.',
    'Рейтинг только с аккаунтом. Войдите или зарегистрируйтесь. С другом можно играть по нику.':
      'Rating needs an account. Sign in or sign up. You can still play a friend by nickname.',
    'Рейтинговый подбор только после подтверждения email. Проверьте почту или нажмите «Выслать ссылку снова».':
      'Rated matchmaking needs a confirmed email. Check your mail or tap Send link again.',
    '• Дополнительные уровни AI: КМС, МС, ГРОССМЕЙСТЕР, БОГ':
      '• Extra AI levels: candidate master, master, grandmaster, god',
    '• Приоритетный доступ к новым тестовым функциям':
      '• Priority access to new test features',
    '• Сетевая игра (ранний доступ — по заявкам)':
      '• Online play (early access — by request)',
    '• Сезонные турниры и рейтинговые матчи':
      '• Seasonal tournaments and rated matches',
    'Трехмерные шахматы: играть онлайн бесплатно на кубе 8×8×8. Бездна — партия против компьютера или друга, правила ходов и задачи. Без рекламы.':
      'Three-dimensional chess: play online free on an 8×8×8 cube. Bezdna — a game vs the computer or a friend, move rules and puzzles. No ads.',
    'Трехмерные шахматы — играть онлайн | Бездна 8×8×8':
      'Three-dimensional chess — play online | Bezdna 8×8×8',

    // rating page
    'РЕЙТИНГ НАЧИСЛЯЕТСЯ ТОЛЬКО В ОНЛАЙН PvP-ПАРТИЯХ.\n      PvAI И ЛОКАЛЬНЫЕ ПАРТИИ НЕ ИЗМЕНЯЮТ РЕЙТИНГ.':
      'RATING IS AWARDED ONLY IN ONLINE PvP GAMES.\n      PvAI AND LOCAL GAMES DO NOT CHANGE RATING.',
    'РЕЙТИНГ НАЧИСЛЯЕТСЯ ТОЛЬКО В ОНЛАЙН PvP-ПАРТИЯХ. PvAI И ЛОКАЛЬНЫЕ ПАРТИИ НЕ ИЗМЕНЯЮТ РЕЙТИНГ.':
      'RATING IS AWARDED ONLY IN ONLINE PvP GAMES. PvAI AND LOCAL GAMES DO NOT CHANGE RATING.',
    'РЕЙТИНГ НАЧИСЛЯЕТСЯ ТОЛЬКО В ОНЛАЙН PvP-ПАРТИЯХ И ТОЛЬКО С АККАУНТОМ.\n      PvAI, ЛОКАЛЬНЫЕ ПАРТИИ И ИГРА ГОСТЕМ НЕ ИЗМЕНЯЮТ РЕЙТИНГ.':
      'RATING IS AWARDED ONLY IN ONLINE PvP GAMES AND ONLY WITH AN ACCOUNT.\n      PvAI, LOCAL GAMES AND GUEST PLAY DO NOT CHANGE RATING.',
    'РЕЙТИНГ НАЧИСЛЯЕТСЯ ТОЛЬКО В ОНЛАЙН PvP-ПАРТИЯХ И ТОЛЬКО С АККАУНТОМ. PvAI, ЛОКАЛЬНЫЕ ПАРТИИ И ИГРА ГОСТЕМ НЕ ИЗМЕНЯЮТ РЕЙТИНГ.':
      'RATING IS AWARDED ONLY IN ONLINE PvP GAMES AND ONLY WITH AN ACCOUNT. PvAI, LOCAL GAMES AND GUEST PLAY DO NOT CHANGE RATING.',
    'БАЗОВЫЙ СТАРТ ДЛЯ НОВОГО ИГРОКА: 1200.\n      РАСЧЕТ ИДЕТ ПО СИСТЕМЕ ELO.':
      'BASE START FOR A NEW PLAYER: 1200.\n      CALCULATION USES THE ELO SYSTEM.',
    'БАЗОВЫЙ СТАРТ ДЛЯ НОВОГО ИГРОКА: 1200. РАСЧЕТ ИДЕТ ПО СИСТЕМЕ ELO.':
      'BASE START FOR A NEW PLAYER: 1200. CALCULATION USES THE ELO SYSTEM.',

    // network rating how-to
    '⭐ Рейтинг в сети (как работает)': '⭐ Online rating (how it works)',
    '• Рейтинг считается только в онлайн PvP.': '• Rating counts only in online PvP.',
    '• Рейтинг считается только в онлайн PvP и только с аккаунтом.': '• Rating counts only in online PvP and only with an account.',
    '• Калибровка: 3 первые онлайн PvP-партии, K=60.': '• Calibration: first 3 online PvP games, K=60.',
    '• После калибровки: до 30 партий K=40, затем K=20, для 2000+ K=10.':
      '• After calibration: up to 30 games K=40, then K=20, for 2000+ K=10.',
    '• Антинакрутка: не более 3 рейтинговых игр в день с одним соперником.':
      '• Anti-boosting: at most 3 rated games per day with the same opponent.',
    '• Матчмейкинг: подбор в диапазоне около ±200 рейтинга.':
      '• Matchmaking: pairing within about ±200 rating.',
    'СЕТЕВОЙ РЕЖИМ УЖЕ ДОСТУПЕН: ИЩИТЕ СВОБОДНОГО СОПЕРНИКА ИЛИ ПРИГЛАСИТЕ ПО НИКУ.':
      'ONLINE MODE IS AVAILABLE: FIND A FREE OPPONENT OR INVITE BY NICKNAME.',
    'ПОЛЕ КОНТАКТА НИЖЕ — ДЛЯ НОВОСТЕЙ О ТУРНИРАХ И РЕЙТИНГОВЫХ СЕЗОНАХ.':
      'THE CONTACT FIELD BELOW IS FOR TOURNAMENT AND RATING-SEASON NEWS.',

    // subscription FAQ fragments
    '1) Что получаю сразу? — Расширенные уровни AI и ранний доступ к тестам.':
      '1) What do I get right away? — Extra AI levels and early access to tests.',
    '2) Как долго? — Год от оплаты, без автосписания. Потом вернётся разряд, который стоял до покупки. Продлить — снова оплатить.':
      '2) How long? — One year from payment, no auto-renewal. Then the previous AI level returns. Renew by paying again.',
    '1) Что получаю сразу? — Сильные уровни AI и право играть в турнире. Таблицу турнира можно смотреть без оплаты.':
      '1) What do I get right away? — Strong AI levels and the right to play in the tournament. You can view the tournament table without paying.',
    '3) Турнир без подписки? — Смотреть можно. Играть — нет. Нужна живая годовая подписка.':
      '3) Tournament without a subscription? — You can watch. You cannot play. You need a live yearly subscription.',
    '3) Когда сеть? — Сначала ранний доступ по waitlist, затем публичная бета.':
      '3) When is online play? — Early access via waitlist first, then public beta.',
    '4) Сеть? — Игра с человеком открыта без подписки. Подписка нужна для сильных уровней компьютера и для турнира.':
      '4) Online play? — Playing a person is open without a subscription. A subscription is for the stronger computer levels and the tournament.',
    '— Расширенные уровни AI и ранний доступ к тестам.': '— Extra AI levels and early access to tests.',
    '— Год от оплаты, без автосписания. Потом вернётся разряд, который стоял до покупки. Продлить — снова оплатить.':
      '— One year from payment, no auto-renewal. Then the previous AI level returns. Renew by paying again.',
    '— Сначала ранний доступ по waitlist, затем публичная бета.':
      '— Early access via waitlist first, then public beta.',

    // tournament page
    'Первый турнир Бездны': 'First Bezdna tournament',
    'Вход: только с годовой подпиской': 'Entry: yearly subscription only',
    'Статус: запись ещё не открыта': 'Status: registration is not open yet',
    'Статус: проверяем запись': 'Status: checking registration',
    'Статус: запись открыта': 'Status: registration is open',
    'Таблицу можно смотреть без оплаты. Сесть за доску — только с живой годовой подпиской.':
      'Anyone can view the table. Sitting at the board needs a live yearly subscription.',
    'Правила': 'Rules',
    'Отбор: все играют все туры. Победа 1, ничья ½, поражение 0.':
      'Qualifying: everyone plays every round. Win 1, draw ½, loss 0.',
    'В финал выходят лучшие 16.': 'The top 16 go to the final.',
    'Финал: на вылет, до чемпиона.': 'Final: knockout, down to a champion.',
    'Запись партии: сетевые партии остаются на сервере. PGN можно скачать себе.':
      'Game record: online games stay on the server. You can still download the PGN.',
    'Запись партии: скачать PGN самому. В аккаунте архива нет.':
      'Game record: download the PGN yourself. There is no archive in the account.',
    'Таблица': 'Table',
    'Место': 'Place',
    'Ник': 'Nick',
    'Очки': 'Points',
    'Партии': 'Games',
    'Пока никого нет': 'Nobody yet',
    'Запись ещё не открыта — в таблице пока пусто.': 'Registration is not open yet — the table is still empty.',
    'Загружаем таблицу.': 'Loading the table.',
    'Таблицу сейчас не удалось загрузить.': 'The table could not be loaded just now.',
    'Пока никто не записался.': 'Nobody has signed up yet.',
    'Запись открыта. Очки появятся после партий.': 'Registration is open. Points will appear after the games.',
    'вы': 'you',
    'Пары тура': 'Round pairings',
    'Пары появятся, когда начнётся тур.': 'Pairings will appear when the round starts.',
    'Призы': 'Prizes',
    '1 место — 100 000 ₽': '1st place — 100,000 ₽',
    '2 место — 35 000 ₽': '2nd place — 35,000 ₽',
    '3 место — 15 000 ₽': '3rd place — 15,000 ₽',
    'Если записалось мало': 'If too few sign up',
    'Турнир стартует, когда запишутся 30 игроков с подпиской. Если наберётся меньше, турнир не стартует. Пары появятся, когда начнётся первый тур.':
      'The tournament starts when 30 players with a subscription have signed up. If fewer sign up, it will not start. Pairings will appear when the first round starts.',
    'СМОТРЕТЬ ТАБЛИЦУ': 'VIEW TABLE',
    'КУПИТЬ ПОДПИСКУ, ЧТОБЫ ИГРАТЬ': 'BUY A SUBSCRIPTION TO PLAY',
    'ЗАПИСАТЬСЯ В ТУРНИР': 'SIGN UP FOR THE TOURNAMENT',
    'ВЫ ЗАПИСАНЫ': 'YOU ARE SIGNED UP',
    'Запись в турнир ещё не открыта. Таблицу уже можно смотреть.':
      'Tournament registration is not open yet. You can already view the table.',
    'Сервер турнира ещё не обновлён. Таблицу можно смотреть, запись заработает после обновления сервера.':
      'The tournament server is not updated yet. You can view the table; sign-up will work after the server update.',
    'Чтобы записаться, войдите в аккаунт. Сейчас откроется блок аккаунта.':
      'To sign up, log in to your account. The account box will open now.',
    'Чтобы записаться, подтвердите почту аккаунта.':
      'To sign up, confirm the account email.',
    'Подписка на этом устройстве не найдена. Откройте окно подписки и проверьте, что год действует.':
      'No subscription was found on this device. Open the subscription window and check that the year is active.',
    'Записываем...': 'Signing up...',
    'Для записи нужна живая годовая подписка на этом устройстве.':
      'Sign-up needs a live yearly subscription on this device.',
    'Эта подписка уже записана на другой аккаунт.':
      'This subscription is already signed up on another account.',
    'Слишком много попыток. Подождите и нажмите ещё раз.':
      'Too many attempts. Wait and press again.',
    'Записаться не получилось. Попробуйте ещё раз.':
      'Sign-up did not work. Try again.',
    'Вы записаны в турнир.':
      'You are signed up for the tournament.',
    'Турнирная таблица открыта всем.': 'The tournament table is open to everyone.',
    'Чтобы сесть за доску, нужна годовая подписка — 10 000 ₽.':
      'To sit at the board you need a yearly subscription — 10,000 ₽.',
    'ПОКА ПРОСТО СМОТРЕТЬ': 'JUST WATCH FOR NOW',
    '← ВЕРНУТЬСЯ К ИГРЕ': '← BACK TO THE GAME',

    // about page
    'БЕЗДНА — ТРЁХМЕРНЫЕ ШАХМАТЫ 8×8×8 С ИСКУССТВЕННЫМ ИНТЕЛЛЕКТОМ.\n      ПРОЕКТ СОЗДАН КАК НОВЫЙ ФОРМАТ ШАХМАТ: БОЛЬШЕ ПРОСТРАНСТВА, БОЛЬШЕ ТАКТИКИ, БОЛЬШЕ ВАРИАНТОВ.':
      'BEZDNA — THREE-DIMENSIONAL CHESS 8×8×8 WITH ARTIFICIAL INTELLIGENCE.\n      THE PROJECT IS A NEW CHESS FORMAT: MORE SPACE, MORE TACTICS, MORE VARIATIONS.',
    'БЕЗДНА — ТРЁХМЕРНЫЕ ШАХМАТЫ 8×8×8 С ИСКУССТВЕННЫМ ИНТЕЛЛЕКТОМ. ПРОЕКТ СОЗДАН КАК НОВЫЙ ФОРМАТ ШАХМАТ: БОЛЬШЕ ПРОСТРАНСТВА, БОЛЬШЕ ТАКТИКИ, БОЛЬШЕ ВАРИАНТОВ.':
      'BEZDNA — THREE-DIMENSIONAL CHESS 8×8×8 WITH ARTIFICIAL INTELLIGENCE. THE PROJECT IS A NEW CHESS FORMAT: MORE SPACE, MORE TACTICS, MORE VARIATIONS.',
    '— ТРЁХМЕРНЫЕ ШАХМАТЫ 8×8×8 С ИСКУССТВЕННЫМ ИНТЕЛЛЕКТОМ.\n      ПРОЕКТ СОЗДАН КАК НОВЫЙ ФОРМАТ ШАХМАТ: БОЛЬШЕ ПРОСТРАНСТВА, БОЛЬШЕ ТАКТИКИ, БОЛЬШЕ ВАРИАНТОВ.':
      '— THREE-DIMENSIONAL CHESS 8×8×8 WITH ARTIFICIAL INTELLIGENCE.\n      THE PROJECT IS A NEW CHESS FORMAT: MORE SPACE, MORE TACTICS, MORE VARIATIONS.',
    'В ИГРЕ ДОСТУПНЫ РЕЖИМЫ PvP И PvAI, ИСТОРИЯ ХОДОВ, ЭКСПОРТ ПАРТИИ, ПОДСВЕТКА ХОДОВ,\n      ЗАПИСЬ ВИДЕО ПАРТИИ (ПОЛНАЯ И КОРОТКИЙ КЛИП), РАЗНЫЕ УРОВНИ СИЛЫ AI И ОБУЧАЮЩИЙ РАЗДЕЛ.\n      ЗАПИСЬ КЛЕТКИ: ЭТАЖ, ЖЁЛТАЯ БУКВА, ЗЕЛЁНАЯ ЦИФРА. КЛЕТКА КОРОЛЯ НА СТАРТЕ — 1e1, ФЕРЗЯ — 1d1.':
      'THE GAME HAS PvP AND PvAI MODES, MOVE HISTORY, GAME EXPORT, MOVE HIGHLIGHTS,\n      VIDEO RECORDING (FULL AND SHORT CLIP), DIFFERENT AI LEVELS AND A LEARN SECTION.\n      SQUARE NOTATION: LEVEL, YELLOW LETTER, GREEN DIGIT. KING STARTS ON 1e1, QUEEN ON 1d1.',
    'В ИГРЕ ДОСТУПНЫ РЕЖИМЫ PvP И PvAI, ИСТОРИЯ ХОДОВ, ЭКСПОРТ ПАРТИИ, ПОДСВЕТКА ХОДОВ, ЗАПИСЬ ВИДЕО ПАРТИИ (ПОЛНАЯ И КОРОТКИЙ КЛИП), РАЗНЫЕ УРОВНИ СИЛЫ AI И ОБУЧАЮЩИЙ РАЗДЕЛ. ЗАПИСЬ КЛЕТКИ: ЭТАЖ, ЖЁЛТАЯ БУКВА, ЗЕЛЁНАЯ ЦИФРА. КЛЕТКА КОРОЛЯ НА СТАРТЕ — 1e1, ФЕРЗЯ — 1d1.':
      'THE GAME HAS PvP AND PvAI MODES, MOVE HISTORY, GAME EXPORT, MOVE HIGHLIGHTS, VIDEO RECORDING (FULL AND SHORT CLIP), DIFFERENT AI LEVELS AND A LEARN SECTION. SQUARE NOTATION: LEVEL, YELLOW LETTER, GREEN DIGIT. KING STARTS ON 1e1, QUEEN ON 1d1.',
    'СЕТЕВАЯ ИГРА УЖЕ ДОСТУПНА: МОЖНО ИСКАТЬ СВОБОДНОГО СОПЕРНИКА И ПРИГЛАШАТЬ ИГРОКА ПО НИКУ.\n      СЕРВЕРНЫЙ РЕЖИМ РАБОТАЕТ В РЕАЛЬНОМ ВРЕМЕНИ.':
      'ONLINE PLAY IS AVAILABLE: YOU CAN FIND A FREE OPPONENT OR INVITE A PLAYER BY NICKNAME.\n      THE SERVER MODE WORKS IN REAL TIME.',
    'СЕТЕВАЯ ИГРА УЖЕ ДОСТУПНА: МОЖНО ИСКАТЬ СВОБОДНОГО СОПЕРНИКА И ПРИГЛАШАТЬ ИГРОКА ПО НИКУ. СЕРВЕРНЫЙ РЕЖИМ РАБОТАЕТ В РЕАЛЬНОМ ВРЕМЕНИ.':
      'ONLINE PLAY IS AVAILABLE: YOU CAN FIND A FREE OPPONENT OR INVITE A PLAYER BY NICKNAME. THE SERVER MODE WORKS IN REAL TIME.',
    'РЕЙТИНГ И ЗВАНИЯ: РЕЙТИНГ НАЧИСЛЯЕТСЯ ТОЛЬКО В ОНЛАЙН PvP (НЕ В PvAI И НЕ В ЛОКАЛЬНОМ РЕЖИМЕ).\n      СТАРТ — 1200. ШКАЛА ЗВАНИЙ: ТЬМА → СУМЕРКИ → ПОЛУМРАК → СВЕТ → СТРАННИК → МАСТЕР → ХРАНИТЕЛЬ → АРХИТЕКТОР → ВЛАСТЕЛИН → БЕЗДНА.':
      'RATING & TITLES: RATING IS AWARDED ONLY IN ONLINE PvP (NOT PvAI AND NOT LOCAL).\n      START — 1200. TITLE SCALE: DARKNESS → TWILIGHT → DUSK → LIGHT → WANDERER → MASTER → KEEPER → ARCHITECT → OVERLORD → BEZDNA.',
    'РЕЙТИНГ И ЗВАНИЯ: РЕЙТИНГ НАЧИСЛЯЕТСЯ ТОЛЬКО В ОНЛАЙН PvP (НЕ В PvAI И НЕ В ЛОКАЛЬНОМ РЕЖИМЕ). СТАРТ — 1200. ШКАЛА ЗВАНИЙ: ТЬМА → СУМЕРКИ → ПОЛУМРАК → СВЕТ → СТРАННИК → МАСТЕР → ХРАНИТЕЛЬ → АРХИТЕКТОР → ВЛАСТЕЛИН → БЕЗДНА.':
      'RATING & TITLES: RATING IS AWARDED ONLY IN ONLINE PvP (NOT PvAI AND NOT LOCAL). START — 1200. TITLE SCALE: DARKNESS → TWILIGHT → DUSK → LIGHT → WANDERER → MASTER → KEEPER → ARCHITECT → OVERLORD → BEZDNA.',
    'РЕЙТИНГ И ЗВАНИЯ: РЕЙТИНГ НАЧИСЛЯЕТСЯ ТОЛЬКО В ОНЛАЙН PvP И ТОЛЬКО С АККАУНТОМ (НЕ В PvAI И НЕ В ЛОКАЛЬНОМ РЕЖИМЕ).\n      СТАРТ — 1200. ШКАЛА ЗВАНИЙ: ТЬМА → СУМЕРКИ → ПОЛУМРАК → СВЕТ → СТРАННИК → МАСТЕР → ХРАНИТЕЛЬ → АРХИТЕКТОР → ВЛАСТЕЛИН → БЕЗДНА.':
      'RATING & TITLES: RATING IS AWARDED ONLY IN ONLINE PvP AND ONLY WITH AN ACCOUNT (NOT PvAI AND NOT LOCAL).\n      START — 1200. TITLE SCALE: DARKNESS → TWILIGHT → DUSK → LIGHT → WANDERER → MASTER → KEEPER → ARCHITECT → OVERLORD → BEZDNA.',
    'РЕЙТИНГ И ЗВАНИЯ: РЕЙТИНГ НАЧИСЛЯЕТСЯ ТОЛЬКО В ОНЛАЙН PvP И ТОЛЬКО С АККАУНТОМ (НЕ В PvAI И НЕ В ЛОКАЛЬНОМ РЕЖИМЕ). СТАРТ — 1200. ШКАЛА ЗВАНИЙ: ТЬМА → СУМЕРКИ → ПОЛУМРАК → СВЕТ → СТРАННИК → МАСТЕР → ХРАНИТЕЛЬ → АРХИТЕКТОР → ВЛАСТЕЛИН → БЕЗДНА.':
      'RATING & TITLES: RATING IS AWARDED ONLY IN ONLINE PvP AND ONLY WITH AN ACCOUNT (NOT PvAI AND NOT LOCAL). START — 1200. TITLE SCALE: DARKNESS → TWILIGHT → DUSK → LIGHT → WANDERER → MASTER → KEEPER → ARCHITECT → OVERLORD → BEZDNA.',
    'АККАУНТ С ПОЧТОЙ, ПОДТВЕРЖДЕНИЕМ И ВОССТАНОВЛЕНИЕМ ПАРОЛЯ УЖЕ ЕСТЬ.\n      СТРАНИЦА ТУРНИРА И ЗАПИСЬ ТОЖЕ ЕСТЬ.\n      ДАЛЬШЕ: СЕЗОННЫЕ ТАБЛИЦЫ, РАСШИРЕННАЯ АНАЛИТИКА ПАРТИЙ И БОЛЕЕ ГЛУБОКИЙ AI.':
      'AN ACCOUNT WITH EMAIL, CONFIRMATION AND PASSWORD RESET IS ALREADY HERE.\n      THE TOURNAMENT PAGE AND SIGN-UP ARE HERE TOO.\n      NEXT: SEASON TABLES, DEEPER GAME ANALYTICS AND STRONGER AI.',
    'АККАУНТ С ПОЧТОЙ, ПОДТВЕРЖДЕНИЕМ И ВОССТАНОВЛЕНИЕМ ПАРОЛЯ УЖЕ ЕСТЬ. СТРАНИЦА ТУРНИРА И ЗАПИСЬ ТОЖЕ ЕСТЬ. ДАЛЬШЕ: СЕЗОННЫЕ ТАБЛИЦЫ, РАСШИРЕННАЯ АНАЛИТИКА ПАРТИЙ И БОЛЕЕ ГЛУБОКИЙ AI.':
      'AN ACCOUNT WITH EMAIL, CONFIRMATION AND PASSWORD RESET IS ALREADY HERE. THE TOURNAMENT PAGE AND SIGN-UP ARE HERE TOO. NEXT: SEASON TABLES, DEEPER GAME ANALYTICS AND STRONGER AI.',
    'ОБРАТНАЯ СВЯЗЬ И СООБЩЕСТВО:': 'FEEDBACK AND COMMUNITY:',
    'ПРИНЦИП ПРОЕКТА: БЕЗ НАВЯЗЧИВОЙ РЕКЛАМЫ. В ИГРЕ НЕТ И НЕ ПЛАНИРУЕТСЯ РЕКЛАМНЫХ БАННЕРОВ.':
      'PROJECT PRINCIPLE: NO INTRUSIVE ADS. THERE ARE NO AD BANNERS AND NONE ARE PLANNED.',
    'Поставщик: Савельев Иван Геннадьевич, ИНН 505005427014.':
      'Provider: Ivan Gennadyevich Savelyev, TIN 505005427014.',
    'Поставщик: Савельев Иван Геннадьевич, самозанятый, ИНН 505005427014.':
      'Provider: Ivan Gennadyevich Savelyev, self-employed, TIN 505005427014.',
    'Телефон: +7 965 113-36-30. Почта: info@bezdnachess.com.':
      'Phone: +7 965 113-36-30. Email: info@bezdnachess.com.',
    'Контакты': 'Contacts',
    'Оферта': 'Offer',
    'Возврат': 'Refund',
    'Данные': 'Data',
    'оферта': 'offer',
    'возврат': 'refund',
    'контакты': 'contacts',
    'Текстовые разделы': 'Text sections',
    'Сделайте один ход для закрепления шага 2': 'Make one move to lock in step 2',
    'Курс новичка завершён. Сыграйте короткую партию с AI': 'Beginner course done. Play a short game vs AI',
    'ходов': 'moves',
    'ХОДОВ': 'MOVES',
    'Ходов:': 'Moves:',
    'ХОД:': 'MOVE:',
    'пат-риск': 'stalemate risk',
    'ПОБЕДА': 'WINS',
    'Победили': 'Winner:',
    'это вы': 'you',
    'ЗАБЫЛИ ПАРОЛЬ': 'FORGOT PASSWORD',
    'Условия': 'Terms',
    'Решено: 0/18': 'Solved: 0/60',
    'Отменять пока нечего. Сначала ход: нажмите фигуру, потом зелёный шар.': 'Nothing to undo yet. First move: tap a piece, then a green orb.',
    'Ход отменён. Фигура снова на старой клетке, запись убрана. Можно ходить заново: фигура, потом шар.': 'Move undone. The piece is back on the old square and the log line is gone. You can move again: piece, then orb.',
    'УРОВЕНЬ ПРОТИВНИКА: 2 РАЗРЯД': 'OPPONENT LEVEL: ADVANCED',
    'Вы победили AI': 'You beat the AI',
    'Вы проиграли AI': 'You lost to the AI',
    'Подписка — 10 000 ₽ в год, без автосписания. Через год, если вы не продлите подписку, вернется разряд, который был до покупки.':
      'Subscription — 10,000 ₽ per year, no auto-renewal. After a year, if you do not renew, the AI level returns to what it was before purchase.',

    // puzzles in the game
    'Белые ходят. На доске чёрный король. Для мата в один и два хода — мало фигур; для мата в три — два ферзя и ещё одна. Куб можно крутить. Ходы — как в партии: клик по фигуре, потом по зелёному шару.':
      'White moves. The black king is on the board. Mate in one or two needs few pieces; mate in three needs two queens and one more piece. You can turn the cube. Moves work as in a game: click a piece, then a green orb.',
    'Белые ходят. На доске чёрный король. Для мата в один и два хода — мало фигур; для мата в три — два ферзя и ещё одна.\n      Куб можно крутить. Ходы — как в партии: клик по фигуре, потом по зелёному шару.':
      'White moves. The black king is on the board. Mate in one or two needs few pieces; mate in three needs two queens and one more piece. You can turn the cube. Moves work as in a game: click a piece, then a green orb.',
    'Мат в 1 ход': 'Mate in 1',
    'Мат в 2 хода': 'Mate in 2',
    'Мат в 3 хода': 'Mate in 3',
    'Одного ферзя мало — чёрный король уходит. Здесь два ферзя плюс ладья, слон или конь.':
      'One queen is not enough: the black king walks away. Here there are two queens plus a rook, bishop or knight.',
    'Ещё шесть задач': 'Six more puzzles',
    'У чёрных лишняя фигура, два ферзя или мат в два с пешкой на доске. Не копии первых серий.':
      'Black has an extra piece, two queens, or a mate in two with a pawn on the board. These are not copies of the first sets.',
    'Сложные: мат в 1': 'Hard: mate in 1',
    'Сложные: мат в 2': 'Hard: mate in 2',
    'Сложные: мат в 3': 'Hard: mate in 3',
    'У чёрных лишние фигуры. Ищи единственный мат.':
      'Black has extra pieces. Find the only mate.',
    'Помехи у чёрных, больше ответов. Сначала точный ход, потом мат.':
      'Black has extra pieces and more replies. First the exact move, then mate.',
    'Два ферзя и ладья, в части задач у чёрных лишняя фигура. Форсированный мат в три.':
      'Two queens and a rook, and in some puzzles Black has an extra piece. A forced mate in three.',
    'Своя задача': 'Your own puzzle',
    'Бери фигуры из ящика, ставь на клетки куба, потом жми «Начать».':
      'Take pieces from the box, put them on the cube, then press Start.',
    '✏️ Расставить фигуры': '✏️ Place pieces',
    'Сначала': 'Restart',
    'К списку': 'Back to list',
    'Расстановка задачи': 'Puzzle setup',
    'Мат в': 'Mate in',
    '1 ход': '1 move',
    '2 хода': '2 moves',
    '3 хода': '3 moves',
    'без лимита': 'no limit',
    'Очистить': 'Clear',
    '▶ Начать': '▶ Start',
    'Выбери фигуру в ящике. Клик по клетке — жёлтый шарик. Двойной клик по шарику — поставить. Без фигуры в руке клик по фигуре на доске — снять. Королей рядом ставить нельзя.':
      'Pick a piece in the box. Click a square for a yellow orb. Double-click the orb to place it. With no piece in hand, click a piece on the board to remove it. Kings cannot stand next to each other.',
    'Один ход белых.': 'One White move.',
    'Два хода белых.': 'Two White moves.',
    'Три хода белых.': 'Three White moves.',
    'Белые ходят первыми.': 'White moves first.',
    'Лимита ходов нет. ': 'No move limit. ',
    'Фигура не выбрана. Кликни фигуру на доске, чтобы снять.':
      'No piece selected. Click a piece on the board to remove it.',
    'Выбери фигуру в ящике. Клик — жёлтый шарик на клетке, двойной клик — поставить.':
      'Pick a piece in the box. Click for a yellow orb, double-click to place it.',
    'Доска очищена. Ставь фигуры заново.': 'The board is cleared. Place the pieces again.',
    'Сначала выбери фигуру в ящике внизу.': 'First pick a piece in the box below.',
    'Так нельзя: короли рядом — оба под боем. Оставь между ними хотя бы одну клетку.':
      'Not allowed: the kings are next to each other and both are under attack. Leave at least one square between them.',
    'Так нельзя: король окажется под боем. Выбери другую клетку.':
      'Not allowed: the king would be under attack. Choose another square.',
    'Короли стоят рядом — оба под боем. Раздвинь их.':
      'The kings stand next to each other and both are under attack. Move them apart.',
    'Белый король под боем. Поправь расстановку.': 'The white king is under attack. Fix the setup.',
    'Чёрный король под боем. Поправь расстановку.': 'The black king is under attack. Fix the setup.',
    'Кликни по клетке внутри куба.': 'Click a square inside the cube.',
    'Сначала кликни клетку (жёлтый шарик), потом двойной клик по ней.':
      'First click a square for the yellow orb, then double-click it.',
    'Нужен ровно один белый король и один чёрный король.':
      'You need exactly one white king and one black king.',
    'Поставь по одному королю каждой стороны, потом жми «Начать».':
      'Place one king for each side, then press Start.',
    'Позиция с твоей расстановки.': 'A position from your setup.',
    'без лимита ходов': 'no move limit',
    'Мат. Задача решена.': 'Checkmate. Puzzle solved.',
    '🏆 МАТ. Задача решена.': '🏆 CHECKMATE. Puzzle solved.',
    'Это не мат в срок. Нажми «Сначала».': 'This is not mate in time. Press Restart.',
    'Мат есть, но не в заданное число ходов.': 'There is mate, but not in the given number of moves.',
    'Пат. Это ничья, не мат. Нажми «Сначала».': 'Stalemate. That is a draw, not mate. Press Restart.',
    'Ходы кончились, мата нет.': 'Moves are over, and there is no mate.',
    'У чёрных нет хода.': 'Black has no move.',
    'Белые': 'White',
    'Чёрные': 'Black',
    'король': 'king',
    'ферзь': 'queen',
    'ладья': 'rook',
    'слон': 'bishop',
    'конь': 'knight',
    'пешка': 'pawn',
    'бел': 'white',
    'чёрн': 'black',

    'Мат в 1 ход. Ферзь': 'Mate in 1. Queen',
    'Мат в 1 ход. Ферзь, другой угол': 'Mate in 1. Queen, other corner',
    'Мат в 1 ход. Ладья': 'Mate in 1. Rook',
    'Мат в 1 ход. Ладья, другой угол': 'Mate in 1. Rook, other corner',
    'Мат в 1 ход. Слон': 'Mate in 1. Bishop',
    'Мат в 1 ход. Слон, другой угол': 'Mate in 1. Bishop, other corner',
    'Мат в 2 хода. Угол 8a8': 'Mate in 2. Corner 8a8',
    'Мат в 2 хода. Угол 1h1': 'Mate in 2. Corner 1h1',
    'Мат в 2 хода. Угол 8h8': 'Mate in 2. Corner 8h8',
    'Мат в 2 хода. Угол 1a1': 'Mate in 2. Corner 1a1',
    'Мат в 2 хода. Угол 8a1': 'Mate in 2. Corner 8a1',
    'Мат в 2 хода. Угол 1h8': 'Mate in 2. Corner 1h8',
    'Мат в 3 хода. Два ферзя и ладья': 'Mate in 3. Two queens and a rook',
    'Мат в 3 хода. Два ферзя и ладья (2)': 'Mate in 3. Two queens and a rook (2)',
    'Мат в 3 хода. Ферзь на 8a8': 'Mate in 3. Queen on 8a8',
    'Мат в 3 хода. Два ферзя и слон': 'Mate in 3. Two queens and a bishop',
    'Мат в 3 хода. Два ферзя и конь': 'Mate in 3. Two queens and a knight',
    'Мат в 3 хода. Угол 8h8': 'Mate in 3. Corner 8h8',
    'Мат в 1 ход. Ладья, у чёрных конь': 'Mate in 1. Rook, Black has a knight',
    'Мат в 1 ход. Ферзь, у чёрных ладья': 'Mate in 1. Queen, Black has a rook',
    'Мат в 1 ход. Слон, у чёрных пешка': 'Mate in 1. Bishop, Black has a pawn',
    'Мат в 1 ход. Два ферзя': 'Mate in 1. Two queens',
    'Мат в 2 хода. Ферзь, у чёрных пешка': 'Mate in 2. Queen, Black has a pawn',
    'Мат в 2 хода. Зеркало, у чёрных пешка': 'Mate in 2. Mirror, Black has a pawn',

    'Ферзь идёт на 7b7. Белый король на 6c6 держит эту клетку.':
      'The queen goes to 7b7. The white king on 6c6 holds that square.',
    'Зеркало: ферзь на 2g2.': 'Mirror: queen to 2g2.',
    'Ладья на 8h8. Слон и король режут уходы.': 'Rook to 8h8. The bishop and king cut off the escapes.',
    'Ладья на 1a1.': 'Rook to 1a1.',
    'Слон на 7a7. Ладья режет этаж.': 'Bishop to 7a7. The rook cuts the level.',
    'Слон на 2h2.': 'Bishop to 2h2.',
    'Сначала король на 6c6. Потом ферзь на 7b7, что бы ни ответил чёрный.':
      'First the king to 6c6. Then the queen to 7b7, whatever Black replies.',
    'Король на 3f3, затем ферзь на 2g2.': 'King to 3f3, then queen to 2g2.',
    'Король на 6f6, затем ферзь на 7g7.': 'King to 6f6, then queen to 7g7.',
    'Король на 3c3, затем ферзь на 2b2.': 'King to 3c3, then queen to 2b2.',
    'Король на 6c3, затем ферзь на 7b2.': 'King to 6c3, then queen to 7b2.',
    'Король на 3f6, затем ферзь на 2g7.': 'King to 3f6, then queen to 2g7.',
    'Ферзь с 8h2 на 8b8. Дальше мат в два, что бы ни ответил чёрный.':
      'Queen from 8h2 to 8b8. Then mate in two, whatever Black replies.',
    'Ферзь с 8h2 на 8b8.': 'Queen from 8h2 to 8b8.',
    'Ферзь с 1h1 на 8a8.': 'Queen from 1h1 to 8a8.',
    'Ферзь с 8h2 на 8b8. Слон режет поля.': 'Queen from 8h2 to 8b8. The bishop cuts squares.',
    'Ферзь с 8h2 на 8b8. Конь в поддержке.': 'Queen from 8h2 to 8b8. The knight supports.',
    'Зеркало: ферзь с 8a2 на 8g8.': 'Mirror: queen from 8a2 to 8g8.',
    'Ладья на 8h8. Чёрный конь на 3f3 не спасает.': 'Rook to 8h8. The black knight on 3f3 does not save Black.',
    'Ферзь на 7b7. Ладья чёрных на 5a5 далеко.': 'Queen to 7b7. The black rook on 5a5 is far away.',
    'Слон на 7a7. Пешка на 4e4 не держит.': 'Bishop to 7a7. The pawn on 4e4 does not hold.',
    'Два ферзя, но мат один: 3b3 на 7b7.': 'Two queens, but only one mate: 3b3 to 7b7.',
    'Сначала король на 6c6. Пешка на 2b2 ходит, но мат всё равно.':
      'First the king to 6c6. The pawn on 2b2 can move, but it is still mate.',
    'Король на 3f3, затем ферзь на 2g2. Пешка на 8g7.':
      'King to 3f3, then queen to 2g2. Pawn on 8g7.',

    // gift / pay status
    'Введите ник друга, оплатите 10 000 ₽ и отправьте ему ссылку.':
      'Enter your friend’s nick, pay 10,000 ₽ and send them the link.',
    'Введите ник друга и откройте оплату. Ссылка для друга появится только после успешной оплаты.':
      'Enter your friend’s nick and open payment. The friend link appears only after successful payment.',
    'Введите ник получателя.': 'Enter the recipient nickname.',
    'Оплата открыта. Скопируйте ссылку и отправьте другу: ':
      'Payment opened. Copy the link and send it to: ',
    'Оплата открыта. Подписка другу НЕ включена, пока оплата не пройдёт. После оплаты Payform вернёт вас на сайт — тогда появится ссылка для друга.':
      'Payment opened. The gift is NOT active until payment succeeds. After payment Payform returns you here — then the friend link appears.',
    'Оплата подтверждена. Скопируйте ссылку и отправьте другу: ':
      'Payment confirmed. Copy the link and send it to: ',
    'Оплата прошла. Скопируйте ссылку для друга — подписка включится у него, когда он откроет ссылку.':
      'Payment succeeded. Copy the friend link — their subscription unlocks when they open it.',
    'Оплата прошла. Подписка на этом устройстве включена до ':
      'Payment succeeded. Subscription on this device is active until ',
    'Откроется оплата 10 000 ₽. Подписка включится только после успешной оплаты, когда Payform вернёт вас на сайт.':
      'Payment of 10,000 ₽ will open. Subscription unlocks only after successful payment, when Payform returns you to the site.',
    'Ссылка скопирована. Отправьте её другу.': 'Link copied. Send it to your friend.',
    'Скопируйте ссылку вручную из поля выше.': 'Copy the link manually from the box above.',
    'Сначала нажмите «Оплатить и подарить».': 'Press “Pay & Gift” first.',
    'Ссылка появится после успешной оплаты.': 'The link appears after successful payment.',
    'Подарочная подписка для ': 'Gift subscription for ',
    ' включена до ': ' is active until ',
    'Введите ник получателя. После подключения платежей отправка заработает.':
      'Enter the recipient nickname.',
    'Пока работает только заглушка: подарок будет доступен после подключения платежей.':
      'Enter a nickname, pay, then send the redeem link to your friend.',

    // battleship (morskoy-boy.html)
    'Морской бой | БЕЗДНА — играть онлайн бесплатно': 'Battleship | BEZDNA — play online free',
    'БЕЗДНА — МОРСКОЙ БОЙ': 'BEZDNA — BATTLESHIP',
    'Сонар · поле 10–16 · ночь и волны · bezdnachess.com': 'Sonar · board 10–16 · night & waves · bezdnachess.com',
    '🌙 Ночь': '🌙 Night',
    'Ночной режим': 'Night mode',
    '↻ Поворот': '↻ Rotate',
    'Повернуть корабль': 'Rotate ship',
    'Авто-расстановка': 'Auto-place',
    'К бою!': 'To battle!',
    'Новая игра': 'New game',
    '🔊 Звук': '🔊 Sound',
    'Звук вкл/выкл': 'Sound on/off',
    'Загрузка…': 'Loading…',
    'Корабли: —': 'Ships: —',
    'Выстрелы: 0': 'Shots: 0',
    'Звание командира': 'Commander rank',
    'Рейтинг сохраняется в браузере и на сервере Бездны.': 'Rank is saved in the browser and on the Bezdna server.',
    '▸ Все звания': '▸ All ranks',
    '▾ Скрыть звания': '▾ Hide ranks',
    'Режим': 'Mode',
    'Против компьютера': 'Vs computer',
    'Два игрока': 'Two players',
    'Онлайн': 'Online',
    'Онлайн — комната': 'Online — room',
    'Ваш позывной': 'Your callsign',
    'Создать комнату': 'Create room',
    'Код комнаты (6 знаков)': 'Room code (6 chars)',
    'Войти по коду': 'Join by code',
    '📋 Скопировать ссылку': '📋 Copy link',
    'Подключение к серверу…': 'Connecting to server…',
    'Размер поля': 'Board size',
    'Флот — выберите корабль': 'Fleet — pick a ship',
    'Легенда': 'Legend',
    'Корабли — силуэты (видны только на своём поле)': 'Ships are silhouettes (visible only on your board)',
    'попадание': 'hit',
    'промах': 'miss',
    'потоплен — оранжевый след': 'sunk — orange mark',
    'Кнопка «🌙 Ночь» — море, луна, волны.': '“🌙 Night” — sea, moon, waves.',
    'Звания растут за победы (сохраняются в браузере).': 'Ranks grow with wins (saved in the browser).',
    '«Онлайн» — создайте комнату и отправьте ссылку другу.': '“Online” — create a room and send the link to a friend.',
    'Корабли не соприкасаются, даже углами.': 'Ships may not touch, even by corners.',
    'МОЁ ПОЛЕ': 'MY BOARD',
    'ПОЛЕ ПРОТИВНИКА': 'ENEMY BOARD',
    'Победа!': 'Victory!',
    'Посмотреть поле': 'Review board',
    'Юнга': 'Cabin boy',
    'Матрос': 'Sailor',
    'Старшина': 'Petty officer',
    'Боцман': 'Boatswain',
    'Мичман': 'Midshipman',
    'Лейтенант': 'Lieutenant',
    'Капитан 3 ранга': 'Captain 3rd rank',
    'Капитан 2 ранга': 'Captain 2nd rank',
    'Капитан 1 ранга': 'Captain 1st rank',
    'Контр-адмирал': 'Rear admiral',
    'Адмирал флота': 'Fleet admiral',
    'катер': 'boat',
    'сторож': 'patrol',
    'эсминец': 'destroyer',
    'крейсер': 'cruiser',
    'линкор': 'battleship',
    'авианосец': 'carrier',
    'Командир': 'Commander',
    'Игрок 1': 'Player 1',
    'Игрок 2': 'Player 2',
    'Расстановка — игрок 1': 'Placement — player 1',
    'ИГРОК 1 - РАССТАНОВКА': 'PLAYER 1 — PLACEMENT',
    'Клик по полю — поставить корабль. «Авто» — случайно. «К бою!» — когда флот готов.':
      'Click the board to place a ship. “Auto” — random. “To battle!” — when the fleet is ready.',
    'пал.': 'deck',
    'корабль': 'ship',
    'Все корабли на воде ✓': 'All ships afloat ✓',
    'ЖДЁМ СОПЕРНИКА': 'WAITING FOR OPPONENT',
    'ПОЛЕ СОПЕРНИКА': "OPPONENT'S BOARD",
    'ИГРОК 1 — РАССТАНОВКА': 'PLAYER 1 — PLACEMENT',
    'ИГРОК 2 — РАССТАНОВКА': 'PLAYER 2 — PLACEMENT',
    'ИГРОК 1': 'PLAYER 1',
    'ИГРОК 2': 'PLAYER 2',
    'ФЛОТ КОМПЬЮТЕРА (открыто)': 'COMPUTER FLEET (revealed)',
    'ВРАГ:': 'ENEMY:',
    'ПОЛЕ КОМПЬЮТЕРА': 'COMPUTER BOARD',
    'Комната': 'Room',
    'Онлайн — лобби': 'Online — lobby',
    'Скопируйте ссылку и отправьте другу. Он откроет её в браузере.':
      'Copy the link and send it to a friend. They open it in the browser.',
    'Создайте комнату или введите код от друга.': 'Create a room or enter a friend’s code.',
    'против': 'vs',
    'ждём соперника': 'waiting for opponent',
    'Расстановка': 'Placement',
    'Флот отправлен. Ждём соперника…': 'Fleet sent. Waiting for opponent…',
    'Расставьте корабли и нажмите «К бою!».': 'Place your ships and press “To battle!”.',
    'Выберите корабль слева, клик — поставить. «Поворот» — направление.':
      'Pick a ship on the left, click to place. “Rotate” — direction.',
    'Ваш ход — стреляйте!': 'Your turn — fire!',
    'Ход соперника…': "Opponent's turn…",
    'Кликните по правому полю. Попал — стреляете снова.':
      'Click the right board. Hit — you shoot again.',
    'Подождите, соперник целится…': 'Wait, the opponent is aiming…',
    'Ход компьютера…': "Computer's turn…",
    'Кликните по полю компьютера. Попал — стреляете снова.':
      'Click the computer board. Hit — you shoot again.',
    'Подождите, сонар обрабатывает…': 'Wait, sonar is processing…',
    'Бой — ход игрока': 'Battle — player turn',
    'Игрок 1 стреляет по правому полю.': 'Player 1 shoots at the right board.',
    'Игрок 2 стреляет по левому полю.': 'Player 2 shoots at the left board.',
    'Партия окончена': 'Match over',
    'Видны все корабли — можно изучить расстановку. «Новая игра» слева.':
      'All ships are visible — review the placement. “New game” on the left.',
    'Нажмите «Посмотреть поле» в окне результата.': 'Press “Review board” in the result window.',
    'Враг:': 'Enemy:',
    'клеток': 'cells',
    'Корабли:': 'Ships:',
    'Выстрелы:': 'Shots:',
    'максимальное звание': 'max rank',
    '☀️ День': '☀️ Day',
    '🔇 Тихо': '🔇 Mute',
    'Рейтинг сохранён в браузере и на сервере Бездны.': 'Rank saved in the browser and on the Bezdna server.',
    'Рейтинг сохранён в браузере. Сервер временно недоступен.':
      'Rank saved in the browser. Server temporarily unavailable.',

    // tic-tac-toe
    'Крестики-нолики 3D | БЕЗДНА — играть онлайн бесплатно': '3D Tic-Tac-Toe | BEZDNA — play online free',
    '❌ КРЕСТИКИ-НОЛИКИ БЕЗДНЫ': '❌ BEZDNA TIC-TAC-TOE',
    'Свернуть панель': 'Collapse panel',
    '▲ Развернуть панель': '▲ Expand panel',
    '3D поле в космосе | Один тап — выбор сферы, двойной тап — красный крест':
      '3D field in space | One tap — select a sphere, double tap — red cross',
    '🎮 Новая игра! Твой ход (КРАСНЫЙ КРЕСТ)': '🎮 New game! Your move (RED CROSS)',
    '🔄 Сброс': '🔄 Reset',
    '🤖 Ход AI': '🤖 AI move',
    'Правила и управление (нажми, чтобы развернуть)': 'Rules & controls (tap to expand)',
    '❌ КРАСНЫЙ КРЕСТ': '❌ RED CROSS',
    '— объёмный, три оси': '— volumetric, three axes',
    '⭕ СИНИЙ НОЛИК': '⭕ BLUE NOUGHT',
    '— объёмный, с бликом': '— volumetric, with a highlight',
    '✨ ЗЕЛЁНОЕ СИЯНИЕ': '✨ GREEN GLOW',
    '— победная линия': '— winning line',
    '🏆 Победа:': '🏆 Win:',
    '3 в ряд': '3 in a row',
    '5 в ряд': '5 in a row',
    '🖱️ Один клик / тап по пустой сфере →': '🖱️ One click / tap on an empty sphere →',
    'выбор': 'select',
    '(золотая подсветка)': '(gold highlight)',
    '🖱️ Двойной клик / двойной тап по': '🖱️ Double click / double tap on',
    'той же': 'the same',
    'выбранной сфере → поставить': 'selected sphere → place a',
    'крестик': 'cross',
    '📱 Палец — вращение · два пальца — зум · мышь: ЛКМ+drag / колёсико / ПКМ панорама':
      '📱 Finger — rotate · two fingers — zoom · mouse: LMB+drag / wheel / RMB pan',
    '🤖 AI ходит автоматически после твоего хода (ставит': '🤖 AI moves automatically after your turn (places a',
    'нолик': 'nought',
    '⚫ 3×3×3 | цель: 3 в ряд': '⚫ 3×3×3 | goal: 3 in a row',
    '🔴 ТВОЙ ХОД! Поставь КРАСНЫЙ КРЕСТИК': '🔴 YOUR MOVE! Place a RED CROSS',
    '🔵 AI думает ... (ставит синий нолик)': '🔵 AI thinking ... (places a blue nought)',
    'Один тап / клик — выбор сферы · двойной тап / двойной ЛКМ — крестик':
      'One tap / click — select a sphere · double tap / double LMB — cross',
    'Палец / ЛКМ+drag — вращение  ·  два пальца / колёсико — зум':
      'Finger / LMB+drag — rotate  ·  two fingers / wheel — zoom',
    'КРАСНЫЙ КРЕСТ': 'RED CROSS',
    'СИНИЙ НОЛИК': 'BLUE NOUGHT',
    'выиграл!': 'wins!',
    'Ходы выбранной фигуры': 'Moves of the selected piece',
    'рокировка': 'castle',
    'взятие': 'capture',
    'ход фигуры': 'move',
    'Сервер не принял этот ход': 'The server did not accept this move',
    'в ряд': 'in a row',
    'цель:': 'goal:',
    '◆ КОЛЛЕКЦИЯ СКИНОВ': '◆ SKIN COLLECTION',
    'Мой скин': 'My skin',
    'Примерка на одну партию': 'Try-on for one game',
    'Примерить': 'Try on',
    'Коллекция скинов': 'Skin collection',
    'пластмасса': 'plastic',
    'лакированное дерево': 'lacquered wood',
    'Сразу — пластмасса': 'From the start — plastic',
    'Пластмасса открыта сразу.': 'Plastic is open from the start.',
    'янтарь': 'amber',
    'фарфор и золотое кольцо': 'porcelain and a gold ring',
    'мрамор и бронза': 'marble and bronze',
    'зелёный кристалл': 'green crystal',
    'серебро и камни': 'silver and gems',
    'малахит и золото': 'malachite and gold',
    'платина и оникс': 'platinum and onyx',
    'опал': 'opal',
    'Опал упрощён.': 'Opal simplified.',
    'Сразу надеть': 'Wear now',
    'Посмотреть в галерее': 'See in the collection',
    'Закрыть': 'Close',
    'Скин': 'Skin',
    'Открыть коллекцию скинов': 'Open the skin collection',
    'Скин фигур открывается званием. Подписка открывает уровни компьютера, не опал.':
      'A piece skin opens with rank. Subscription opens computer levels, not opal.',
    'ТЬМА и СУМЕРКИ — лакированное дерево': 'DARKNESS and TWILIGHT — lacquered wood',
    'ПОЛУМРАК — янтарь': 'HALF-LIGHT — amber',
    'СВЕТ — фарфор и золотое кольцо': 'LIGHT — porcelain and a gold ring',
    'СТРАННИК — мрамор и бронза': 'WANDERER — marble and bronze',
    'МАСТЕР — зелёный кристалл': 'MASTER — green crystal',
    'ХРАНИТЕЛЬ — серебро и камни': 'KEEPER — silver and gems',
    'АРХИТЕКТОР — малахит и золото': 'ARCHITECT — malachite and gold',
    'ВЛАСТЕЛИН — платина и оникс': 'SOVEREIGN — platinum and onyx',
    'БЕЗДНА (2400) — опал': 'ABYSS (2400) — opal',
    'Опал открывается на звании БЕЗДНА, с рейтинга 2400. Подписка этот скин не продаёт.':
      'Opal opens at rank ABYSS, from rating 2400. Subscription does not sell this skin.',
    'Примерка кончилась с этой партией. Чтобы надеть этот скин, нужно звание. Опал открывается на звании БЕЗДНА (2400).':
      'The try-on ended with this game. To wear this skin you need the rank. Opal opens at rank ABYSS (2400).',
  });

  function detect() {
    try {
      const q = new URLSearchParams(location.search).get('lang');
      if (q === 'ru' || q === 'en') {
        try { localStorage.setItem(KEY, q); } catch (e) {}
        return q;
      }
    } catch (e) {}
    try {
      const saved = localStorage.getItem(KEY);
      if (saved === 'ru' || saved === 'en') return saved;
    } catch (e) {}
    const nav = String(navigator.language || navigator.userLanguage || 'ru').toLowerCase();
    return nav.startsWith('ru') ? 'ru' : 'en';
  }

  let lang = detect();

  function normKey(s) {
    return String(s || '')
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/\u00a0/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  const EN_NORM = Object.create(null);
  Object.keys(EN).forEach((k) => {
    EN_NORM[normKey(k)] = EN[k];
  });

  function t(s) {
    if (s == null) return s;
    const str = String(s);
    if (lang !== 'en') return str;
    if (Object.prototype.hasOwnProperty.call(EN, str)) return EN[str];
    const n = normKey(str);
    if (Object.prototype.hasOwnProperty.call(EN_NORM, n)) {
      return String(EN_NORM[n]).replace(/<br\s*\/?>/gi, '\n');
    }
    return str;
  }

  function translateAttributes(root) {
    root.querySelectorAll('[title], [placeholder], [aria-label]').forEach((el) => {
      ['title', 'placeholder', 'aria-label'].forEach((attr) => {
        if (!el.hasAttribute(attr)) return;
        const raw = el.getAttribute(attr);
        const tr = t(raw);
        if (tr !== raw) el.setAttribute(attr, tr);
      });
    });
  }

  function translateTextNodes(root) {
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    const nodes = [];
    while (walk.nextNode()) nodes.push(walk.currentNode);
    nodes.forEach((node) => {
      const raw = node.nodeValue;
      if (!raw || !/[А-Яа-яЁё]/.test(raw)) return;
      const trimmed = raw.trim();
      if (!trimmed) return;
      const tr = t(trimmed);
      if (tr === trimmed) return;
      node.nodeValue = raw.replace(trimmed, tr);
    });
  }

  function translateBlocks(root) {
    const nodes = root.querySelectorAll(
      'p, h1, h2, h3, summary, #subscription-message, #network-auth-summary, #gift-content #subscription-message, #donation-content #subscription-message, #network-content > #subscription-message'
    );
    nodes.forEach((el) => {
      if (el.querySelector('button, input, textarea, select, a[href]')) return;
      const n = normKey(el.textContent);
      if (!n || !/[А-Яа-яЁё]/.test(n)) return;
      const tr = EN_NORM[n];
      if (!tr) return;
      if (/<[a-z]/i.test(tr)) el.innerHTML = tr;
      else el.textContent = String(tr).replace(/<br\s*\/?>/gi, '\n');
    });
  }

  function applyMeta() {
    if (lang !== 'en') return;
    document.documentElement.lang = 'en';
    const title = t('Трехмерные шахматы — играть онлайн | Бездна 8×8×8');
    if (title) document.title = title;
    const desc = document.querySelector('meta[name="description"]');
    if (desc) {
      const d = t(desc.getAttribute('content') || '');
      if (d) desc.setAttribute('content', d);
    }
    const ogLocale = document.querySelector('meta[property="og:locale"]');
    if (ogLocale) ogLocale.setAttribute('content', 'en_US');
  }

  function pointLegalLinksEn() {
    const map = {
      'kontakty.html': 'kontakty-en.html',
      'oferta.html': 'oferta-en.html',
      'vozvrat.html': 'vozvrat-en.html',
      'politika.html': 'politika-en.html',
      'pravila.html': 'pravila-en.html',
      'kak-hodit.html': 'kak-hodit-en.html',
      'kub-8x8x8.html': 'kub-8x8x8-en.html',
      'zadachi.html': 'zadachi-en.html',
      './kontakty.html': './kontakty-en.html',
      './oferta.html': './oferta-en.html',
      './vozvrat.html': './vozvrat-en.html',
      './politika.html': './politika-en.html',
      './pravila.html': './pravila-en.html',
      './kak-hodit.html': './kak-hodit-en.html',
      './kub-8x8x8.html': './kub-8x8x8-en.html',
      './zadachi.html': './zadachi-en.html'
    };
    document.querySelectorAll('a[href]').forEach((a) => {
      const href = a.getAttribute('href');
      if (map[href]) a.setAttribute('href', map[href]);
    });
  }

  // Английский подвал игры: без ИНН, ФИО и телефона, только почта.
  function simplifyEnFooter() {
    const box = document.getElementById('legal-footer');
    if (!box || lang !== 'en') return;
    const html = box.innerHTML;
    box.innerHTML = html
      .replace(/Provider: Ivan Gennadyevich Savelyev, self-employed, TIN 505005427014\.<br\s*\/?>/i, '')
      .replace(/Поставщик: Савельев Иван Геннадьевич, самозанятый, ИНН 505005427014\.<br\s*\/?>/, '')
      .replace(/Phone: \+7 965 113-36-30\. Email: info@bezdnachess\.com\./, 'Contact: <a href="mailto:info@bezdnachess.com" style="color:#0f0;">info@bezdnachess.com</a>.')
      .replace(/Телефон: \+7 965 113-36-30\. Почта: info@bezdnachess\.com\./, 'Contact: <a href="mailto:info@bezdnachess.com" style="color:#0f0;">info@bezdnachess.com</a>.');
  }

  function applyDomI18n() {
    document.documentElement.lang = lang === 'en' ? 'en' : 'ru';
    if (lang !== 'en') return;
    applyMeta();
    translateBlocks(document.body);
    translateTextNodes(document.body);
    translateAttributes(document.body);
    pointLegalLinksEn();
    simplifyEnFooter();
    // Жёстко проставляем ключевые кнопки интро — чтобы не откатывались на русский
    const yes = document.getElementById('btn-yes');
    const no = document.getElementById('btn-no');
    const skip = document.getElementById('skip-hint');
    if (yes) yes.textContent = t('[ ДА ]');
    if (no) no.textContent = t('[ НЕТ ]');
    if (skip) skip.textContent = t('НАЖМИТЕ ПРОБЕЛ ИЛИ КЛИКНИТЕ ЧТОБЫ ПРОПУСТИТЬ');
  }

  function setLang(next) {
    const n = next === 'en' ? 'en' : 'ru';
    try { localStorage.setItem(KEY, n); } catch (e) {}
    try {
      const url = new URL(location.href);
      url.searchParams.set('lang', n);
      location.assign(url.toString());
    } catch (e) {
      location.reload();
    }
  }

  function mountToggle() {
    const drawer = document.getElementById('menu-drawer');
    if (!drawer || document.getElementById('lang-toggle-btn')) return;
    const btn = document.createElement('button');
    btn.id = 'lang-toggle-btn';
    btn.className = 'menu-btn';
    btn.type = 'button';
    btn.textContent = lang === 'en' ? '🇷🇺 Русский' : '🇬🇧 English';
    btn.title = lang === 'en' ? 'Switch to Russian' : 'Switch to English';
    btn.onclick = function () {
      setLang(lang === 'en' ? 'ru' : 'en');
    };
    drawer.appendChild(btn);
  }

  window.bezdnaLang = lang;
  window.t = t;
  window.setBezdnaLang = setLang;
  window.applyDomI18n = applyDomI18n;
  window.BEZDNA_I18N_EN = EN;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      mountToggle();
      applyDomI18n();
    });
  } else {
    mountToggle();
    applyDomI18n();
  }
})();

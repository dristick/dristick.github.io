// тут всё, что можно менять

// новогодний холм со снегом. 'сам' значит включится 20 декабря и уберётся 15 января, ещё можно true или false
var NEWYEAR = 'сам';

// игры, новые добавляй сверху
// id это адрес страницы игры, латиницей без пробелов. cover это обложка, лежит в этой же папке
// shots это скрины, about текст по абзацам, keys управление. всё это можно не писать
// если url пустой, напишет "в разработке"
var GAMES = [
  {
    id: "creatures-dungeon",
    name: "Creature's Dungeon",
    cover: "creatures-dungeon.jpg",
    text: "Хоррор-рогалик, вид сверху. Играешь за дядю Джона, он застрял в подземелье. Ещё там ходит Боб, и он всё слышит.",
    info: "Windows, 66 МБ, можно бесплатно. Художник 3_kristallik",
    url: "https://drist1ck.itch.io/creatures-dungeon",
    shots: [
      "https://img.itch.zone/aW1hZ2UvNTI5Nzc2MS8zMTgxMTM5MC5qcGc=/original/P2fhB7.jpg",
      "https://img.itch.zone/aW1hZ2UvNTI5Nzc2MS8zMTgxMTQyOS5wbmc=/original/qnteoC.png",
      "https://img.itch.zone/aW1hZ2UvNTI5Nzc2MS8zMTgxMTQzNC5wbmc=/original/HUWjMm.png",
      "https://img.itch.zone/aW1hZ2UvNTI5Nzc2MS8zMTgxMTQ5OC5wbmc=/original/k3nStm.png"
    ],
    about: [
      "Ты дядя Джон, и ты застрял в тёмном подземелье. Задача одна: выбраться любой ценой.",
      "Но ты тут не один. В темноте за тобой ходит монстр Боб, и он слышит каждый твой шаг. Веди себя тихо, прячься в тени и не теряй фонарик.",
      "По подземелью спрятаны 3 рычага. Дёрнешь все, и откроются ворота к порталу на выход.",
      "По дороге попадаются сундуки. В каждом две карточки с улучшениями, а взять можно только одну."
    ],
    keys: [
      ["мышка", "смотреть по сторонам"],
      ["W A S D", "ходить"],
      ["Shift", "бежать"],
      ["Ctrl", "красться"],
      ["E", "взаимодействовать"]
    ]
  }
];

// сервер с комментами, идеями, новостями и лентой из телеги и ютуба
var SERVER = "https://site-test.dristick.workers.dev";

// строчка с тиктоком под новостями. если поставить "", её не будет
var TIKTOK = "dristi4ek";
// когда выложишь первый видос, поставь true, и под строчкой появятся сами видосы
var TIKTOK_VIDEO = false;

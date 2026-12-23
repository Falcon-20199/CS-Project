-- Recreates the current esports database (schema and data)

create database if not exists esports;
use esports;

drop table if exists player_ratings;
drop table if exists player_stats;
drop table if exists matches;
drop table if exists players;
drop table if exists teams;

create table teams (
    team_id int primary key,
    team_name varchar(20) not null,
    region varchar(20),
    coach_name varchar(20)
);

create table players (
    player_id int primary key,
    tag_name varchar(15) not null,
    real_name varchar(20),
    team_id int,
    foreign key (team_id) references teams(team_id)
);

create table matches (
    match_id int primary key,
    tour_name varchar(30) not null,
    match_date datetime,
    team1_id int,
    team2_id int,
    team1_score int default 0,
    team2_score int default 0,
    winner_team_id int,
    status varchar(15) default 'Upcoming',
    foreign key (team1_id) references teams(team_id),
    foreign key (team2_id) references teams(team_id),
    foreign key (winner_team_id) references teams(team_id)
);

create table player_stats (
    stat_id int primary key,
    match_id int,
    player_id int,
    kills int default 0,
    deaths int default 0,
    assists int default 0,
    dmg int default 0,
    mvp int default 0 check (mvp in (0, 1)),
    aces int default 0,
    foreign key (player_id) references players(player_id),
    foreign key (match_id) references matches(match_id)
);

create table player_ratings (
    rating_id int primary key,
    player_id int,
    matches_played int default 0,
    kd_ratio decimal(5,2) default 0.00,
    avg_dmg decimal(7,2) default 0.00,
    perf_score decimal(7,2) default 0.00,
    foreign key (player_id) references players(player_id)
);

insert into teams values
(101, 'LOUD', 'Americas', 'Bruno Garcia'),
(102, 'NRG', 'Americas', 'Bonkar Rench'),
(103, 'EDG', 'China', 'Autumn'),
(104, 'GE', 'Pacific', 'Platoon'),
(105, 'FNATIC', 'EMEA', 'Elmapuddy'),
(106, 'SENTINELS', 'Americas', 'Kaplan'),
(107, 'T1', 'EMEA', 'kim dong-gun');

insert into players values
(201, 'Falcon', 'Robin', 107),
(202, 'Victor', 'Vinay', 107),
(203, 'Less', 'Felipe', 101),
(204, 'Saadhak', 'Matias', 101),
(205, 'Cauanzin', 'Cauan', 101),
(206, 'Something', 'Abhishek', 102),
(207, 'Jampi', 'Jon', 102),
(208, 'Ethan', 'Ethan', 102),
(209, 'Crashies', 'Austin', 102),
(210, 'S0m', 'Sam', 102),
(211, 'Erde', 'Ram Altman', 103),
(212, 'Reflex', 'Nikhil', 107),
(213, 'ZmjjKK', 'Zheng', 103),
(214, 'CHICHOO', 'Wan', 103),
(215, 'Smoggy', 'Zhang', 103),
(216, 'Xavier', 'Vinod', 104),
(217, 'Jingg', 'Chad', 104),
(218, 'SkRossi', 'Ganesh', 104),
(219, 'Lightning', 'Abhirup', 104),
(220, 'Texture', 'Kim', 104),
(221, 'Derke', 'Nikita', 105),
(222, 'Boaster', 'Jake', 105),
(223, 'Alfajer', 'Emir', 105),
(224, 'Chronicle', 'Timofey', 105),
(225, 'Leo', 'Leo', 105),
(226, 'TenZ', 'Tyson', 107),
(227, 'Zekken', 'Zachary', 106),
(228, 'Sacy', 'Gustavo', 106),
(229, 'Johnqt', 'Mohamed', 106),
(230, 'Zellsis', 'Jordan', 106),
(231, 'Shadow', 'Mayank', 107),
(232, 'Munchkin', 'Anay', 103),
(233, 'Buzz', 'Harshit', 106),
(234, 'Mete0r', 'Sam', 101),
(235, 'Kick', 'Harry', 101);

insert into matches values
(301, 'VCT Americas Kickoff', '2026-12-04 18:00:00', 101, 102, 13, 10, 101, 'Completed'),
(302, 'VCT Pacific vs China', '2026-12-06 19:30:00', 103, 104, 13, 8, 103, 'Completed'),
(303, 'VCT Masters Clash', '2026-12-08 20:00:00', 105, 106, 11, 13, 106, 'Completed'),
(304, 'VCT Upper Semifinal', '2026-12-15 18:00:00', 101, 103, 13, 6, 101, 'Completed'),
(305, 'Open Fixture', '2026-12-22 13:30:00', 107, 103, 0, 0, NULL, 'Upcoming');

insert into player_stats values
-- Match 301: LOUD (101) vs NRG (102) | MVP: Less (203)
(401, 301, 203, 25, 14, 5, 3820, 1, 1),
(402, 301, 204, 15, 17, 13, 2410, 0, 0),
(403, 301, 205, 20, 15, 9, 3050, 0, 0),
(404, 301, 234, 18, 16, 7, 2790, 0, 0),
(405, 301, 235, 19, 16, 6, 2860, 0, 0),
(406, 301, 206, 23, 18, 4, 3540, 0, 1),
(407, 301, 207, 16, 20, 8, 2480, 0, 0),
(408, 301, 208, 17, 19, 11, 2610, 0, 0),
(409, 301, 209, 14, 19, 10, 2210, 0, 0),
(410, 301, 210, 18, 21, 7, 2820, 0, 0),
-- Match 302: EDG (103) vs GE (104) | MVP: ZmjjKK (213)
(411, 302, 211, 20, 14, 8, 3190, 0, 0),
(412, 302, 213, 27, 13, 5, 4210, 1, 1),
(413, 302, 214, 18, 13, 11, 2740, 0, 0),
(414, 302, 215, 19, 15, 9, 2960, 0, 0),
(415, 302, 232, 16, 14, 10, 2580, 0, 0),
(416, 302, 216, 15, 19, 8, 2340, 0, 0),
(417, 302, 217, 21, 20, 4, 3320, 0, 1),
(418, 302, 218, 18, 20, 6, 2890, 0, 0),
(419, 302, 219, 13, 21, 10, 2120, 0, 0),
(420, 302, 220, 16, 20, 7, 2610, 0, 0),
-- Match 303: FNATIC (105) vs SENTINELS (106) | MVP: Zekken (227)
(421, 303, 221, 22, 19, 5, 3480, 0, 0),
(422, 303, 222, 14, 20, 13, 2190, 0, 0),
(423, 303, 223, 21, 17, 6, 3260, 0, 1),
(424, 303, 224, 18, 18, 10, 2810, 0, 0),
(425, 303, 225, 19, 16, 12, 2970, 0, 0),
(426, 303, 227, 27, 16, 6, 4150, 1, 1),
(427, 303, 228, 16, 19, 13, 2540, 0, 0),
(428, 303, 229, 17, 19, 11, 2670, 0, 0),
(429, 303, 230, 18, 20, 9, 2830, 0, 0),
(430, 303, 233, 20, 20, 7, 3090, 0, 0),
-- Match 304: LOUD (101) vs EDG (103) | MVP: Cauanzin (205)
(431, 304, 203, 18, 12, 8, 2980, 0, 0),
(432, 304, 204, 14, 13, 11, 2360, 0, 0),
(433, 304, 205, 24, 11, 7, 3790, 1, 1),
(434, 304, 234, 17, 13, 6, 2810, 0, 0),
(435, 304, 235, 16, 12, 9, 2640, 0, 0),
(436, 304, 211, 16, 18, 5, 2710, 0, 0),
(437, 304, 213, 19, 17, 4, 3120, 0, 0),
(438, 304, 214, 13, 18, 9, 2290, 0, 0),
(439, 304, 215, 12, 18, 10, 2180, 0, 0),
(440, 304, 232, 11, 18, 8, 2040, 0, 0);

insert into player_ratings values
(1, 203, 2, 1.65, 3400.00, 232.00),
(2, 204, 2, 0.97, 2385.00, 144.85),
(3, 205, 2, 1.69, 3420.00, 239.20),
(4, 206, 1, 1.28, 3540.00, 186.40),
(5, 207, 1, 0.80, 2480.00, 120.80),
(6, 208, 1, 0.89, 2610.00, 137.10),
(7, 209, 1, 0.74, 2210.00, 116.10),
(8, 210, 1, 0.86, 2820.00, 128.20),
(9, 211, 2, 1.12, 2950.00, 154.50),
(10, 213, 2, 1.53, 3665.00, 218.65),
(11, 214, 2, 1.00, 2515.00, 145.15),
(12, 215, 2, 0.94, 2570.00, 138.70),
(13, 216, 1, 0.79, 2340.00, 118.40),
(14, 217, 1, 1.05, 3320.00, 161.20),
(15, 218, 1, 0.90, 2890.00, 130.90),
(16, 219, 1, 0.62, 2120.00, 103.20),
(17, 220, 1, 0.80, 2610.00, 120.10),
(18, 221, 1, 1.16, 3480.00, 160.80),
(19, 222, 1, 0.70, 2190.00, 117.90),
(20, 223, 1, 1.24, 3260.00, 183.60),
(21, 224, 1, 1.00, 2810.00, 148.10),
(22, 225, 1, 1.19, 2970.00, 172.70),
(23, 227, 1, 1.69, 4150.00, 262.50),
(24, 228, 1, 0.84, 2540.00, 135.40),
(25, 229, 1, 0.89, 2670.00, 137.70),
(26, 230, 1, 0.90, 2830.00, 136.30),
(27, 232, 2, 0.84, 2310.00, 125.10),
(28, 233, 1, 1.00, 3090.00, 144.90),
(29, 234, 2, 1.21, 2800.00, 162.00),
(30, 235, 2, 1.25, 2750.00, 167.50);

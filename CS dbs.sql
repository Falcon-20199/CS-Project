create database if not exists esports;
use esports; 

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
    mvp int default 0,
    aces int default 0,
    foreign key (player_id) references players(player_id),
    foreign key (match_id) references matches(match_id)
    );  
    
create table player_ratings (
	rating_id int primary key,
    player_id int,
    matches_played int default 0,
    kd_ratio decimal (5,2) default 0.00,
    avg_dmg decimal (7,2) default 0.00,
    perf_score decimal (7,2) default 0.00,
    foreign key (player_id) references players(player_id)
    ); 
    
insert into teams values 
(101, 'LOUD', 'Americas', 'Bruno Garcia'),
(102, 'NRG', 'Americas', 'Bonkar Rench'),
(103, 'EDG', 'China', 'Autumn'),
(104, 'GE', 'Pacific', 'Platoon'),
(105, 'FNATIC', 'EMEA', 'Elmapuddy'),
(106, 'SENTINELS', 'Americas', 'Kaplan'); 

insert into players values 
(201, 'Falcon', 'Robin', 101),
(202, 'Victor', 'Vinay', 101),
(203, 'Less', 'Felipe', 101),
(204, 'Saadhak', 'Matias', 101),
(205, 'Cauanzin', 'Cauan', 101),
(206, 'Something', 'Abhishek', 102),
(207, 'Jampi', 'Jon', 102),
(208, 'Ethan', 'Ethan', 102),
(209, 'Crashies', 'Austin', 102),
(210, 'S0m', 'Sam', 102),
(211, 'Erde', 'Ram Altman', 103),
(212, 'Reflex', 'Nikhil', 103),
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
(226, 'TenZ', 'Tyson', 106),
(227, 'Zekken', 'Zachary', 106),
(228, 'Sacy', 'Gustavo', 106),
(229, 'Johnqt', 'Mohamed', 106),
(230, 'Zellsis', 'Jordan', 106);

insert into matches values 
(301, 'VCT Americas Kickoff', '2026-12-04 18:00:00', 101, 102, 13, 10, 101, 'Completed'),
(302, 'VCT Pacific vs China', '2026-12-06 19:30:00', 103, 104, 13, 8, 103, 'Completed'),
(303, 'VCT Masters Clash', '2026-12-08 20:00:00', 105, 106, 11, 13, 106, 'Completed'),
(304, 'VCT Upper Semifinal', '2026-12-15 18:00:00', 101, 103, 0, 0, NULL, 'Upcoming');

insert into player_stats values 
(401, 301, 201, 26, 15, 6, 3920, 1, 1),
(402, 301, 202, 18, 16, 11, 2740, 0, 0),
(403, 301, 203, 22, 14, 5, 3310, 0, 0),
(404, 301, 204, 15, 17, 14, 2410, 0, 0),
(405, 301, 205, 19, 16, 9, 2890, 0, 0),
(406, 301, 206, 24, 18, 4, 3650, 0, 1),
(407, 301, 207, 16, 19, 8, 2380, 0, 0),
(408, 301, 208, 17, 18, 12, 2620, 0, 0),
(409, 301, 209, 14, 17, 10, 2210, 0, 0),
(410, 301, 210, 19, 18, 7, 2940, 0, 0),
(411, 302, 211, 21, 14, 8, 3240, 0, 0),
(412, 302, 212, 18, 15, 7, 2790, 0, 0),
(413, 302, 213, 28, 14, 5, 4280, 1, 1),
(414, 302, 214, 17, 13, 11, 2650, 0, 0),
(415, 302, 215, 20, 15, 9, 3010, 0, 0),
(416, 302, 216, 15, 18, 8, 2340, 0, 0),
(417, 302, 217, 22, 17, 4, 3410, 0, 1),
(418, 302, 218, 19, 18, 6, 2960, 0, 0),
(419, 302, 219, 13, 19, 11, 2120, 0, 0),
(420, 302, 220, 17, 17, 7, 2680, 0, 0),
(421, 303, 221, 23, 18, 5, 3560, 0, 0),
(422, 303, 222, 14, 19, 13, 2190, 0, 0),
(423, 303, 223, 21, 16, 6, 3290, 0, 1),
(424, 303, 224, 18, 17, 10, 2810, 0, 0),
(425, 303, 225, 19, 15, 12, 2970, 0, 0),
(426, 303, 226, 25, 16, 8, 3890, 0, 1),
(427, 303, 227, 27, 16, 6, 4150, 1, 0),
(428, 303, 228, 16, 17, 14, 2540, 0, 0),
(429, 303, 229, 17, 16, 11, 2670, 0, 0),
(430, 303, 230, 18, 18, 9, 2830, 0, 0);

insert into player_ratings values
(501, 213, 1, 2.00, 4280.00, 292.80),
(502, 201, 1, 1.73, 3920.00, 264.20),
(503, 227, 1, 1.69, 4150.00, 237.50),
(504, 226, 1, 1.56, 3890.00, 235.90),
(505, 211, 1, 1.50, 3240.00, 198.40),
(506, 203, 1, 1.57, 3310.00, 200.10),
(507, 206, 1, 1.33, 3650.00, 202.50),
(508, 223, 1, 1.31, 3290.00, 200.90),
(509, 217, 1, 1.29, 3410.00, 196.10),
(510, 214, 1, 1.31, 2650.00, 179.50),
(511, 215, 1, 1.33, 3010.00, 181.10),
(512, 225, 1, 1.27, 2970.00, 180.70),
(513, 221, 1, 1.28, 3560.00, 173.60),
(514, 205, 1, 1.19, 2890.00, 165.90),
(515, 212, 1, 1.20, 2790.00, 161.90),
(516, 202, 1, 1.13, 2740.00, 162.40),
(517, 229, 1, 1.06, 2670.00, 154.70),
(518, 224, 1, 1.06, 2810.00, 154.10),
(519, 210, 1, 1.06, 2940.00, 149.40),
(520, 228, 1, 0.94, 2540.00, 147.40),
(521, 230, 1, 1.00, 2830.00, 146.30),
(522, 218, 1, 1.06, 2960.00, 147.60),
(523, 204, 1, 0.88, 2410.00, 140.10),
(524, 208, 1, 0.94, 2620.00, 144.20),
(525, 220, 1, 1.00, 2680.00, 140.80),
(526, 207, 1, 0.84, 2380.00, 123.80),
(527, 209, 1, 0.82, 2210.00, 124.10),
(528, 216, 1, 0.83, 2340.00, 122.40),
(529, 222, 1, 0.74, 2190.00, 121.90),
(530, 219, 1, 0.68, 2120.00, 111.20);
    
    
show tables;
select * from teams; 
select * from players;
select * from matches;
select * from player_stats; 
select * from player_ratings; 
    

	
	
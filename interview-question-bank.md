# MarketPulse — Interview Preparation Question Bank

> **Total: 220 questions** · Basic to advanced · Based on `architecture.md`

This question bank follows the MarketPulse system architecture and its eight modules. It is designed for self-study, viva, technical interviews, and project-defense preparation.

**How to use it**
- **Basic:** Focus on definitions, purpose, components, and terminology.
- **Intermediate:** Explain request flows, data relationships, APIs, and security controls.
- **Advanced:** Discuss trade-offs, failure cases, concurrency, testing, and design decisions.
- Practice answering with examples from the MarketPulse workflow.
- The architecture document describes a proposed/reference design; do not claim a feature is implemented unless you can demonstrate it in the source code.

## Contents

1. Section 1 — Project and System Architecture (20)
2. Section 2 — React, Frontend and API Integration (20)
3. Section 3 — Node.js, Express and REST APIs (20)
4. Section 4 — MongoDB, Mongoose and Data Modelling (20)
5. Section 5 — Authentication, JWT and Security (20)
6. Section 6 — Roles and Authorization Design (20)
7. Section 7 — Company, Contact and Lead Management (20)
8. Section 8 — Website Activity and Intent Scoring (20)
9. Section 9 — Campaign Management and Analytics (20)
10. Section 10 — Tasks, Notifications and Socket.IO (20)
11. Section 11 — Advanced Design, Testing and Troubleshooting (20)

---

## Section 1 — Project and System Architecture (20)

1. What problem does MarketPulse solve?
2. What is a B2B sales and marketing intelligence platform?
3. Who are the primary users of MarketPulse?
4. Explain the end-to-end workflow of MarketPulse.
5. Why is the MERN stack suitable for this application?
6. What is the role of React in the architecture?
7. What responsibilities does the Express API server handle?
8. What is the role of Node.js in this project?
9. Why is MongoDB used as the database?
10. What does Mongoose provide on top of MongoDB?
11. Explain the difference between a route, controller, service, and model.
12. Why should business logic be separated from route definitions?
13. Describe the request lifecycle for a protected API.
14. What is the purpose of middleware in Express?
15. Why should authorization be enforced on the backend?
16. What is the purpose of a centralized error handler?
17. What responsibilities belong in config, models, controllers, routes, middleware, services, and utils?
18. What is the difference between a monolithic layered application and microservices?
19. Which modules depend on the Company module, and why?
20. Which architecture decisions in the document are proposals rather than verified implementation details?

## Section 2 — React, Frontend and API Integration (20)

21. What is a React component?
22. What is the difference between props and state?
23. What is the purpose of React Router?
24. What problem does a ProtectedRoute solve?
25. What is the difference between authentication state and authorization state in the frontend?
26. What responsibilities should an AuthProvider handle?
27. Why should API calls be separated into a frontend services layer?
28. What is the difference between Axios and Fetch?
29. How would you handle loading, success, empty, and error states in a React page?
30. How can a React form validate user input before submitting it?
31. What is debouncing, and where could it be useful in company search?
32. Why should large company and lead lists use server-side pagination?
33. How would you prevent unnecessary API requests when changing filters?
34. What is conditional rendering, and how might RoleGuard use it?
35. Why is hiding an admin button not sufficient to secure an API?
36. How would you handle an expired authentication token in the frontend?
37. What is the purpose of reusable UI components?
38. How would you structure a dashboard with KPI cards and chart components?
39. How would you keep chart data synchronized with backend changes?
40. What accessibility and responsive-design considerations matter for MarketPulse pages?

## Section 3 — Node.js, Express and REST APIs (20)

41. What is Node.js, and how does its event-driven model work?
42. What is Express.js?
43. What is a REST API?
44. What makes an API endpoint resource-oriented?
45. What is the difference between GET, POST, PUT, PATCH, and DELETE?
46. When should an API return HTTP 200, 201, 400, 401, 403, 404, or 500?
47. What is the difference between authentication and authorization middleware?
48. How does Express middleware pass control to the next handler?
49. What is the purpose of next() in Express?
50. How would you validate request body, route parameters, and query parameters?
51. Why should MongoDB ObjectIds be validated before querying?
52. How would you design a consistent JSON success response?
53. How would you design a consistent API error response?
54. What is centralized error handling, and why is it useful?
55. How would you implement search, filters, sorting, and pagination in GET /api/companies?
56. Why should sort fields be allowlisted?
57. What is mass assignment, and how can an API prevent it?
58. How would you rate-limit a public activity-ingestion endpoint?
59. What is the difference between controller logic and service logic?
60. How would you version REST APIs if MarketPulse had multiple client versions?

## Section 4 — MongoDB, Mongoose and Data Modelling (20)

61. What is a document database?
62. What is a MongoDB document and collection?
63. What is a Mongoose schema?
64. What is the difference between a Mongoose schema and model?
65. What are ObjectId references?
66. When would you use references instead of embedding documents?
67. Explain the relationships among Users, Companies, Contacts, Leads, and Tasks.
68. What is the purpose of the CampaignAccounts collection?
69. Why should a Contact reference a Company?
70. Which fields would you index in the Companies collection and why?
71. What is a compound index?
72. What is a unique index, and where could MarketPulse use one?
73. What is the difference between find(), findOne(), and aggregate()?
74. What is a MongoDB aggregation pipeline?
75. What do $match, $group, $sort, $project, and $lookup do?
76. How would you implement pagination with MongoDB?
77. What are the trade-offs between skip/limit pagination and cursor-based pagination?
78. Why should APIs avoid populating every related record in a list response?
79. What are Mongoose validation rules and timestamps?
80. How would you preserve historical relationships when a company is archived?

## Section 5 — Authentication, JWT and Security (20)

81. What is authentication?
82. What is authorization?
83. What is password hashing, and why is it different from encryption?
84. What is bcrypt, and what does its salt/work factor achieve?
85. Why must passwords never be stored in plaintext?
86. What is a JSON Web Token?
87. Explain the three parts of a JWT.
88. What information should and should not be placed in a JWT payload?
89. How does a server verify a JWT?
90. What is the purpose of token expiration?
91. What is the Authorization: Bearer header?
92. What are the differences between cookie-based authentication and bearer-token authentication?
93. What do HttpOnly, Secure, and SameSite cookie attributes mean?
94. What is Cross-Site Scripting (XSS), and how can it affect token storage?
95. What is Cross-Site Request Forgery (CSRF), and why is it relevant to cookie authentication?
96. Why should JWT secrets and database credentials be stored in environment variables?
97. Why is HTTPS necessary for authentication?
98. Why should login errors avoid revealing whether an email address exists?
99. What is token revocation, and why does clearing a stateless JWT on logout not revoke a copied token?
100. How would you implement role checks and record-level authorization for a Sales Representative?

## Section 6 — Roles and Authorization Design (20)

101. What roles are defined in MarketPulse?
102. What permissions should an Admin have?
103. What responsibilities belong to a Sales Manager?
104. What can a Sales Representative do?
105. What can a Marketing Manager do?
106. What is role-based access control (RBAC)?
107. What is the difference between role-based and attribute/record-based access control?
108. Why should a Sales Representative see only assigned leads?
109. How would you ensure a Sales Manager sees only their team's records?
110. How would you prevent a user from changing their own role through a profile API?
111. Where should the server obtain the authenticated user's role?
112. Why is trusting a role sent in the request body unsafe?
113. How should the backend handle a valid token with an insufficient role?
114. What is the difference between HTTP 401 and 403?
115. How would you protect an endpoint that is accessible to Admins and Marketing Managers only?
116. How should authorization be applied to a company detail endpoint?
117. How can analytics endpoints leak data if role scoping is missing?
118. How would you test access to another representative's lead?
119. Should frontend route guards and backend authorization both exist? Explain.
120. How would you audit sensitive actions such as role changes or lead reassignment?

## Section 7 — Company, Contact and Lead Management (20)

121. What does a Company represent in MarketPulse?
122. What fields should a Company document contain?
123. What are the company status values?
124. What are the company size categories?
125. How would you implement company search by name?
126. How would you combine industry, location, size, and status filters?
127. Why should intent score be calculated by the backend rather than accepted from the client?
128. When might archiving a company be safer than deleting it?
129. What is a Contact in this system?
130. Can one company have multiple contacts? How would you model that?
131. What fields are required for a Contact?
132. What is a Lead, and how is it different from a Contact?
133. Why can a Lead reference both a Company and a Contact?
134. What are the seven lead stages defined in the architecture?
135. How would you validate a lead status update?
136. How would you assign a lead to an eligible sales representative?
137. How should the system record lead notes and interactions?
138. How would you track lead conversion?
139. What should happen if a lead references a company that does not exist?
140. How would you design an activity/history view for a company with many contacts and leads?

## Section 8 — Website Activity and Intent Scoring (20)

141. What is the purpose of the demonstration ERP website?
142. Which visitor activities does MarketPulse track?
143. What information should an Activity record contain?
144. What is a session identifier, and why is it useful?
145. How can the demo site associate a visitor with a company?
146. Why is commercial-grade anonymous company identification out of scope for this educational project?
147. How should the backend validate incoming activity events?
148. Why should browser-supplied timestamps and company IDs be treated as untrusted?
149. What is idempotency?
150. Why can network retries create duplicate activity events?
151. How would you prevent the same activity from being scored twice?
152. What is buying intent scoring?
153. What points are awarded for a homepage visit?
154. What points are awarded for a product page visit?
155. What points are awarded for a pricing page visit?
156. What points are awarded for a brochure download and a contact form submission?
157. What are the Low, Medium, and High Intent score ranges?
158. Why must the score be capped at 100?
159. How would you update a company's score safely if two activities arrive concurrently?
160. How would you define and test the repeated-visit scoring rule when its time window is not specified?

## Section 9 — Campaign Management and Analytics (20)

161. What is a marketing campaign in MarketPulse?
162. What fields should a Campaign document contain?
163. What are the campaign status values?
164. How does a Marketing Manager define a target audience?
165. How would you find companies matching industry, location, minimum intent score, and company size?
166. What is the purpose of CampaignAccounts?
167. What is the difference between snapshot campaign membership and live audience membership?
168. Which approach gives more reproducible campaign reporting, and why?
169. What campaign performance metrics are required?
170. How would you calculate campaign conversion rate?
171. How should the API handle a campaign with zero targeted companies?
172. What is the purpose of the Analytics Dashboard?
173. Which KPI metrics are required on the dashboard?
174. Which six charts are required by the architecture?
175. Why should dashboard metrics come from database records rather than hardcoded values?
176. What is a MongoDB aggregation pipeline useful for in analytics?
177. How would you calculate leads by status?
178. How would you group leads by month while handling timezone boundaries?
179. How should dashboard data be scoped for Admin, Sales Manager, Sales Representative, and Marketing Manager?
180. What performance problems can arise from aggregation over large collections, and how would indexes and date filters help?

## Section 10 — Tasks, Notifications and Socket.IO (20)

181. What is the purpose of the Task module?
182. What fields should a Task document contain?
183. What are the task status values?
184. How would the application determine whether a task is overdue?
185. What notification events are required by the architecture?
186. What fields should a Notification document contain?
187. Why should notifications be stored in MongoDB if Socket.IO is used?
188. What is Socket.IO, and what problem does it solve?
189. What is the difference between REST polling and server-pushed realtime events?
190. How would a client establish an authenticated Socket.IO connection?
191. Why must a socket connection be authenticated?
192. What is a private user room in Socket.IO?
193. Why should the client not be allowed to subscribe to an arbitrary user room?
194. What is the correct order: persist a notification or emit it to the socket? Why?
195. What happens to a realtime notification if the recipient is offline?
196. How can the notification center load historical notifications?
197. How would you implement read/unread notification state?
198. What is an event-driven architecture, and where is it used in this module?
199. How would you prevent duplicate notifications when a domain event is retried?
200. What is an outbox pattern, and when might it improve notification reliability?

## Section 11 — Advanced Design, Testing and Troubleshooting (20)

201. Design the complete request flow when a visitor submits the demo website contact form.
202. Trace how a pricing-page visit becomes an updated company intent score.
203. Explain how a high-intent score could result in a notification to an authorized user.
204. How would you make activity ingestion and score updates resilient to duplicate requests?
205. What race condition could occur when two activities update the same company's score simultaneously?
206. How would you test the JWT authentication middleware independently?
207. How would you test role-based access for all four user roles?
208. What test cases would you write for company search, filtering, sorting, and pagination?
209. How would you test the score classification boundaries at 39, 40, 69, and 70?
210. How would you test that the intent score never exceeds 100?
211. How would you test campaign audience selection when company attributes change later?
212. How would you validate dashboard aggregation results against known test records?
213. How would you test Socket.IO private-room isolation between two users?
214. What should happen if MongoDB is unavailable while an API request is being processed?
215. How would you prevent sensitive information from appearing in application logs?
216. How would you investigate a slow company-list API?
217. How would you investigate a dashboard that displays stale metrics?
218. What should a sanitized .env.example contain, and what must it never contain?
219. What would you monitor in production to assess API health, database performance, and notification delivery?
220. If you were asked to evolve MarketPulse for multiple organizations (multi-tenancy), what data isolation and authorization changes would you design?

## Interview practice checklist

- [ ] I can explain the complete MarketPulse architecture without reading notes.
- [ ] I can draw the request lifecycle from React through Express and MongoDB.
- [ ] I can explain JWT authentication, bcrypt password hashing, and backend authorization.
- [ ] I can explain the relationships among all nine collections.
- [ ] I can trace an activity event through intent scoring and notification generation.
- [ ] I can explain the campaign audience and analytics workflows.
- [ ] I can explain Socket.IO authentication, private rooms, and persistent notification history.
- [ ] I can discuss validation, idempotency, indexes, pagination, and testing.
- [ ] I can distinguish requirements from proposed implementation decisions.

## Source and scope

Prepared from the repository's `architecture.md` on the `docs/module-architecture-diagrams` branch. Questions stay within the concepts and design decisions described there; where the architecture leaves a decision open, questions ask the candidate to reason about that decision rather than assume an implementation.

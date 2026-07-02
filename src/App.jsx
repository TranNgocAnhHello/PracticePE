import { BrowserRouter, Routes, Route, Navigate, Link, useNavigate, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Container, Row, Col, Form, Card, Button } from 'react-bootstrap';

const API_URL = 'http://localhost:9999';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/movies" element={<MovieListPage />} />
        <Route path="/tickets/create" element={<TicketBookingPage />} />
        <Route path="*" element={<Navigate to="/movies" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

function MovieListPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const status = new URLSearchParams(location.search).get('status');

  const [movies, setMovies] = useState([]);
  const [allGenres, setAllGenres] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedGenres, setSelectedGenres] = useState([]);

  useEffect(() => {
    loadMovies();
  }, [status]);

  const loadMovies = async () => {
    try {
      const url = status ? `${API_URL}/movies?status=${status}` : `${API_URL}/movies`;
      const res = await fetch(url);
      const data = await res.json();
      setMovies(data);

      const allRes = await fetch(`${API_URL}/movies`);
      const allData = await allRes.json();
      const genres = [...new Set(allData.flatMap((m) => m.genre || []))];
      setAllGenres(genres);
    } catch (error) {
      console.error(error);
    }
  };

  const handleGenreChange = (genre) => {
    if (selectedGenres.includes(genre)) {
      setSelectedGenres(selectedGenres.filter((g) => g !== genre));
    } else {
      setSelectedGenres([...selectedGenres, genre]);
    }
  };

  const filteredMovies = movies.filter((movie) => {
    const matchesSearch = (movie.title || '').toLowerCase().trim().startsWith(search.toLowerCase().trim());
    const matchesGenre = selectedGenres.length === 0 || (movie.genre && movie.genre.some((g) => selectedGenres.includes(g)));
    return matchesSearch && matchesGenre;
  });

  return (
    <Container className="py-4">
      <h2 className="mb-4">Movie List</h2>
      
      {/* Ô tìm kiếm Search */}
      <Row className="mb-4">
        <Col>
          <Form.Control
            type="text"
            placeholder="Search movie title..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </Col>
      </Row>

      <Row>
        {/* Bộ lọc bên TRÁI xếp theo chiều DỌC đúng như ban đầu */}
        <Col md={3} className="mb-4">
          <h5>Genres</h5>
          {allGenres.map((genre) => (
            <Form.Check
              key={genre}
              type="checkbox"
              id={`genre-${genre}`}
              label={genre}
              checked={selectedGenres.includes(genre)}
              onChange={() => handleGenreChange(genre)}
              className="mb-2"
            />
          ))}
        </Col>

        {/* Danh sách phim ở bên PHẢI */}
        <Col md={9}>
          <Row>
            {filteredMovies.map((movie) => (
              <Col md={4} sm={6} key={movie.id} className="mb-4">
                <Card className="h-100 border text-start">
                  <Card.Img 
                    variant="top" 
                    src="/movie_thumbnail.png" 
                    onError={(e) => { e.target.src = "https://via.placeholder.com/150"; }} 
                  />
                  
                  <div className="p-3 border-bottom">
                    <h5 className="fw-bold m-0 text-dark">{movie.title}</h5>
                  </div>

                  <Card.Body className="p-0 d-flex flex-column justify-content-between">
                    <div>
                      {/* Thể loại dạng text thuần ngăn cách bằng dấu chấm phẩy */}
                      <div className="p-3 border-bottom text-muted small">
                        Genre: {movie.genre ? movie.genre.join('; ') : ''}
                      </div>

                      {/* Thời lượng phim */}
                      <div className="p-3 border-bottom text-muted small">
                        Duration: {movie.duration} minutes
                      </div>
                    </div>

                    <div className="p-2">
                      <Button 
                        className="w-100 py-2" 
                        variant="primary" 
                        onClick={() => navigate(`/tickets/create?movie_id=${movie.id}`)}
                      >
                        Create Ticket
                      </Button>
                    </div>
                  </Card.Body>
                </Card>
              </Col>
            ))}
          </Row>
        </Col>
      </Row>
    </Container>
  );
}

function TicketBookingPage() {
  const location = useLocation();
  const movieId = new URLSearchParams(location.search).get('movie_id');

  const [movie, setMovie] = useState(null);
  const [showtimes, setShowtimes] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [users, setUsers] = useState([]);

  const [selectedShowtime, setSelectedShowtime] = useState(null);
  const [selectedUser, setSelectedUser] = useState('');
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (movieId) loadData();
  }, [movieId]);

  const loadData = async () => {
    try {
      const movieRes = await fetch(`${API_URL}/movies/${movieId}`);
      setMovie(await movieRes.json());

      const [showtimeRes, roomRes, ticketRes, userRes] = await Promise.all([
        fetch(`${API_URL}/showtimes?movieId=${movieId}`),
        fetch(`${API_URL}/rooms`),
        fetch(`${API_URL}/tickets`),
        fetch(`${API_URL}/users?role=customer`)
      ]);

      setShowtimes(await showtimeRes.json());
      setRooms(await roomRes.json());
      setTickets(await ticketRes.json());
      setUsers(await userRes.json());
    } catch (error) {
      console.error(error);
    }
  };

  const formatDateTime = (timeString) => {
    if (!timeString) return '';
    const d = new Date(timeString);
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()} - ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  const toggleSeat = (seat) => {
    if (selectedSeats.some((s) => s.id === seat.id)) {
      setSelectedSeats(selectedSeats.filter((s) => s.id !== seat.id));
    } else {
      setSelectedSeats([...selectedSeats, seat]);
    }
  };

  const totalPrice = () => {
    if (!selectedShowtime) return 0;
    return selectedSeats.reduce((sum, seat) => sum + (seat.type === 'VIP' ? selectedShowtime.price * 1.2 : selectedShowtime.price), 0);
  };

  const createTickets = async () => {
    if (!selectedUser || !selectedShowtime || selectedSeats.length === 0) {
      alert('Please select User, Showtime and Seats!');
      return;
    }
    setLoading(true);
    try {
      for (const seat of selectedSeats) {
        await fetch(`${API_URL}/tickets`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            showTimeId: selectedShowtime.id,
            seatId: seat.id,
            userId: selectedUser,
            price: seat.type === 'VIP' ? selectedShowtime.price * 1.2 : selectedShowtime.price,
            status: 'booked',
            bookedAt: new Date().toISOString(),
            paymentMethod: 'cash'
          })
        });
      }
      alert('Tickets created successfully!');
      setSelectedSeats([]);
      loadData();
    } catch (e) {
      alert('Error creating tickets');
    }
    setLoading(false);
  };

  if (!movie) return <Container className="py-4">Loading...</Container>;

  const currentRoom = selectedShowtime ? rooms.find((r) => r.id === selectedShowtime.roomId) : null;
  const bookedIds = selectedShowtime ? tickets.filter((t) => t.showTimeId === selectedShowtime.id && (t.status === 'booked' || t.status === 'paid')).map((t) => t.seatId) : [];

  return (
    <Container className="py-4">
      <Link to="/movies" className="btn btn-outline-secondary mb-3">Back to Movies</Link>
      <h3>Book Ticket: {movie.title}</h3>
      
      <Form.Group className="mb-3">
        <Form.Label className="fw-bold">User</Form.Label>
        <Form.Select value={selectedUser} onChange={(e) => setSelectedUser(e.target.value)}>
          <option value="">Select user</option>
          {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </Form.Select>
      </Form.Group>

      <h5>Showtimes</h5>
      {showtimes.map((st) => {
        const room = rooms.find((r) => r.id === st.roomId);
        const active = selectedShowtime?.id === st.id;
        return (
          <Form.Check
            key={st.id}
            type="radio"
            name="showtime"
            className={`p-2 border rounded mb-2 ${active ? 'bg-light' : ''}`}
            label={`${formatDateTime(st.startTime)} | ${room?.roomName || 'Room'} | ${st.price} VND`}
            checked={active}
            onChange={() => {
              setSelectedShowtime(st);
              setSelectedSeats([]);
            }}
          />
        );
      })}

      {selectedShowtime && currentRoom && (
        <>
          <h5 className="mt-4">Seat Map</h5>
          <div className="d-flex flex-wrap gap-2">
            {currentRoom.seats && currentRoom.seats.map((seat) => {
              const booked = bookedIds.includes(seat.id);
              const selected = selectedSeats.some((s) => s.id === seat.id);
              const bg = booked ? '#adb5bd' : selected ? '#dc3545' : seat.type === 'VIP' ? '#ffc107' : '#87CEEB';

              return (
                <Button
                  key={seat.id}
                  disabled={booked}
                  onClick={() => toggleSeat(seat)}
                  style={{ backgroundColor: bg, border: 'none', color: '#000', width: 70 }}
                >
                  {seat.id}
                </Button>
              );
            })}
          </div>
          <div className="mt-4">
            <h5>Total: {totalPrice().toLocaleString()} VND</h5>
          </div>
          <Button className="mt-3" onClick={createTickets} disabled={loading}>
            {loading ? 'Creating...' : 'Create Ticket'}
          </Button>
        </>
      )}
    </Container>
  );
}

export default App;
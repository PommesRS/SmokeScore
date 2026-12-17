import { useEffect, useState } from 'react'
import { Counter, Stats, Login, SignUp, ProtectedRoute, Friends, Map, Settings, About, Inventory, ProfilePage,
  Style, Paywall, PaywallStats, PaywallRender, EventPopup, Events, Support, Badges, Collectables, PetCustomization, Quests, 
  PetMain} from './index.js';
import {Home, Palette, BarChart, LocationOn, Diversity3, MilitaryTech, SmokingRooms, AccountCircle, PersonAdd, People, Logout, Group, Work} from '@mui/icons-material'
import SettingsIcon from '@mui/icons-material/Settings';
import MenuIcon from '@mui/icons-material/Menu';
import {Container, Box, Button, Typography, Stack, ClickAwayListener, Divider, Dialog, DialogTitle,Drawer, Badge, List, ListItem, ListItemIcon, 
  ListItemButton, ListItemText, Menu, MenuItem, Avatar, BottomNavigation, BottomNavigationAction, Chip, useTheme} from '@mui/material';
import {Routes, Route, Navigate, useLocation, useNavigate} from 'react-router-dom';
import { useUserAuth } from '../context/userAuthConfig.jsx';
import { onMessage, getToken } from 'firebase/messaging';
import { db, messaging } from '../firebase.js';
import { collection, doc, getDoc, updateDoc, arrayRemove, arrayUnion, setDoc, onSnapshot, GeoPoint, Timestamp } from "@firebase/firestore";
import { onBackgroundMessage } from 'firebase/messaging/sw';
import dayjs from 'dayjs';
import { useGeolocated } from "react-geolocated";
import WhatsNew from './WhatsNew/WhatsNew.jsx';
import { useFriendChat } from '../context/friendChat.jsx';
import { useUserCollectables } from '../context/userCollectables.jsx';
import { isSupported } from "firebase/messaging"

export function ListItemCustom ({children, text}) {
  return(
    <>
      <ListItemIcon>
          {children}     
      </ListItemIcon>
      <ListItemText primary={text.text} />
    </>
  );
}

const mainColor = getComputedStyle(document.documentElement)
      .getPropertyValue("--main-color")
      .trim();

function App() {
  const [value, setValue] = useState('tracker');
  const [open, setOpen] = useState(false);
  const [topText, setTopText] = useState('Tracker');
  const [compIndex, setCompIndex] = useState(true);
  const [openFRequests, setOpenFRequests] = useState(false);
  const [fRequests, setFRequests] = useState(0);
  const [newInvites, setNewInvites] = useState(0);
  const [fRequestsNames, setfRequestsNames] = useState([]);
  const [getRequestNames, setGetRequestNames] = useState([true])
  const [subscriptionStatus, setSubscriptionStatus] = useState(false)
  const [reload, setReload] = useState(false)
  const navigate = useNavigate();
  const { user, logOut } = useUserAuth();
  const [openEventPopup, setOpenEventPopup] = useState(false)
  const [eventId, setEventId] = useState(null)
  const [eventText, setEventText] = useState(null)
  const [eventDate, setEventDate] = useState(null)
  const [eventSenderName, setEventSenderName] = useState(null)
  const {coords, isGeolocationAvailable, isGeolocationEnabled } =
    useGeolocated({
        positionOptions: {
            enableHighAccuracy: true,
        },
        userDecisionTimeout: 0,
  });
  const friendChat = useFriendChat()
  const collectables = useUserCollectables()
  const theme = useTheme()

  const getSubscriptionStatus = async () => {
    // const docRef = doc(db, "Users", user.uid)
    // if ((await getDoc(docRef)).data().hasPremium) {
    //   setSubscriptionStatus(true)
    // }
    setSubscriptionStatus(false) 
  }

  useEffect(() => {
    isSupported().then((supported) => {
      if(!supported) return
      
      navigator.serviceWorker.addEventListener('message', (event) => {
        if (event.data.data.msgType === 'invite') {
          console.log("Message from SW:", event.data.data);
          setEventId(event.data.data.title)
          setEventText(event.data.data.body)
          setEventDate(event.data.data.eventDate)
          setEventSenderName(event.data.data.senderName)
          setOpenEventPopup(true);
        }else {
            console.log('notification')
        }
      })
    })

    
  }, [])

  useEffect(() => {
    if (!user?.uid) return; 
    const ref = doc(db, "Users", user.uid);
    const refEvents = collection(db, "Events");

    const unsubscribe = onSnapshot(ref, async (snapshot) => {
    if (snapshot.exists()) {
        const data = snapshot.data()
        let i = 0
        let fRequestsNamesLocal = []
        let fRequestLocal = 0

        if (typeof data.events !== 'undefined'){
          await Promise.all(
              (data.events).map(async (event) => {
                const eventDocRef = doc(db, "Events", event)
                const eventData = (await getDoc(eventDocRef)).data()

                if (eventData.status === 'pending' && eventData.sender !== user.uid) {
                  i++
                }
                if (eventData.newMsg === true && eventData.lastMsgSender !== user.uid){
                  i++
                }
              })
          )
        }

        await Promise.all(
          (data.FriendRequests).map(async (friend) => {
            const friendDocRef = doc(db, "Users", friend)
            const friendData = (await getDoc(friendDocRef)).data()
            fRequestsNamesLocal.push({displayName: friendData.displayName, uid: friend})

            fRequestLocal++
          })
        )

        setNewInvites(i)
        setfRequestsNames(fRequestsNamesLocal)
        setFRequests(fRequestLocal)
    }
    });


    return () => {unsubscribe()};
  }, [user?.uid])

  const saveLastPosition = async () => {
    if (!coords || !user) return
    const geopoint = new GeoPoint(coords.latitude, coords.longitude)

     try {
      const userRef = doc(db, 'Users', user.uid);
      //const geopoint = new GeoPoint(coords.latitude)
      await updateDoc(userRef, {
        lastKnownPos: {
          point: geopoint,
          timestamp: Timestamp.now()
        },
      });
    } catch (error) {
      console.log(error)
    }
  }

  const saveFCMToken = async () => {

    if (!user) return;

    const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js')

    const token = await getToken(messaging, {vapidKey: 'BP5WjUBgUmAI5Ec80vu-1BoaoUzooBFr0IIseivX6DYKdtE1b77hw3-WSAQ9NRP3KD1hG8N8pJ6H2JMfWoO8hKI', serviceWorkerRegistration: registration})

    const tokenRef = doc(db, 'Users', user.uid);
    await updateDoc(tokenRef, {
      fcmToken: token,
    });

  }

  useEffect(() => {
    navigate(`/tracker`)

    saveFCMToken()
    getSubscriptionStatus()
  }, [user])

  useEffect(() => {
    saveLastPosition()
  }, [user, coords])

  const fRequestDialogOpen = () => {
    setOpenFRequests(true);
  };
  
  const fRequestDialogClose = () => {
    setOpenFRequests(false);
  };

  const handleRequestAccept = async (friend) => {
    try {
      const docRef = await doc(db, "Users", user.uid)
      //const snapshot = await getCountFromServer((await getDoc(docRef)).data().FriendRequests);
      await updateDoc(docRef, {
        Friends: arrayUnion(friend),
        FriendRequests: arrayRemove(friend)
      })

      fRequestsNames.splice(fRequestsNames.indexOf(friend))
      setfRequestsNames(fRequestsNames.splice(fRequestsNames.indexOf(friend)))
      setFRequests(fRequests - 1)
      setReload(true)
    } catch (error) {
      console.log(error)
    }
    
    try {
      const docRef = await doc(db, "Users", friend)
      //const snapshot = await getCountFromServer((await getDoc(docRef)).data().FriendRequests);
      await updateDoc(docRef, {
        Friends: arrayUnion(user.uid)
      })
    } catch (error) {
      console.log(error)
    }
  }
  
  const handleRequestDeny = async (friend) => {
    try {
      const docRef = doc(db, "Users", user.uid)
      //const snapshot = await getCountFromServer((await getDoc(docRef)).data().FriendRequests);
      await updateDoc(docRef, {
        FriendRequests: arrayRemove(friend)
      })


      fRequestsNames.splice(fRequestsNames.indexOf(friend))


      setFRequests(fRequests - 1)
      setReload(true)
    } catch (error) {
      console.log(error)
    }
    
    try {
      const docRef = await doc(db, "Users", friend)
      //const snapshot = await getCountFromServer((await getDoc(docRef)).data().FriendRequests);
      await updateDoc(docRef, {
        Friends: arrayUnion(user.uid)
      })
    } catch (error) {
      console.log(error)
    }
  }


  function FRequestsDialog ({children}) {
  if (user) {
    return (
      <Dialog sx={{backdropFilter: "blur(2px)"}} onClose={fRequestDialogClose} open={openFRequests}>
        <DialogTitle textAlign={'center'} color='#fff' sx={{textShadow: '4px 4px 3px rgba(0, 0, 0, 0.25)'}}>Freundschaftsanfragen</DialogTitle>
        <List sx={{ p: 0 }}>
          {fRequestsNames ? fRequestsNames.map((friend) => (
            <ListItem sx={{px: 1}} key={friend.uid} >
              <Stack gap={1} p={1} sx={{ borderRadius: 2, boxShadow: 3, bgcolor: 'background.paper', width: '100%' }}>
                <Typography sx={{textAlign: 'center'}}>
                  <Typography component='span' color='primary.light'>{friend.displayName}</Typography>&nbsp;möchte mit dir befreundet sein</Typography>
                <Stack direction={'row'} gap={2} justifyContent='space-around'>
                  <Button variant='outlined' display= {'flex'} alignItems='center' onClick={() => handleRequestDeny(friend.uid)}>Ablehnen</Button>
                  <Button variant='contained' onClick={() => handleRequestAccept(friend.uid)}>Annehmen</Button>
                </Stack>
              </Stack>
            </ListItem>
          )) : <></>}
        </List>
      </Dialog>
    );
  }else {
    return
  }
    
  }

  
  const toggleDrawer = (newOpen) => () => {
    setOpen(newOpen);
  };

  const handleChange = (event, newValue) => {
    setValue(newValue);
    setTopText(newValue);
    console.log(newValue)
    navigate(`/${newValue}`)
  };


  const DrawerList = (
    <Box sx={{width: 250, height: '100vh', color: 'white' }} role="presentation" onClick={toggleDrawer(false)}>
      <List>
        <ListItemButton onClick={() => {navigate(`/friends`); setValue('friends');}}><ListItemCustom text={{text: 'Freunde'}}><Group sx={{color: 'white'}} /></ListItemCustom></ListItemButton>
        <ListItemButton onClick={() => {navigate(`/tracker`); setValue('tracker');}}><ListItemCustom text={{text: 'Tracker'}}><Home sx={{color: 'white'}} /></ListItemCustom></ListItemButton>
        <ListItemButton onClick={() => {navigate(`/stats`); setValue('stats');}}><ListItemCustom text={{text: 'Statistiken'}}><BarChart sx={{color: 'white'}} /></ListItemCustom></ListItemButton>
        <ListItemButton onClick={() => {navigate(`/map`); setValue('map');}}><ListItemCustom text={{text: 'Karte'}}><LocationOn sx={{color: 'white'}} /></ListItemCustom></ListItemButton>
        <ListItemButton onClick={fRequestDialogOpen}><ListItemCustom text={{text: 'Freundschafts Anfragen'}}><Badge badgeContent={fRequests} color='primary'><People sx={{color: 'white'}} /></Badge></ListItemCustom></ListItemButton>
        <ListItemButton onClick={() => {navigate(`/events`); setValue('events');}}><ListItemCustom text={{text: 'Einladungen'}}><Badge badgeContent={newInvites} color='primary'><Diversity3 sx={{color: 'white'}} /></Badge></ListItemCustom></ListItemButton>
        
      </List>
      <Divider sx={{border: '1px solid rgba(255, 255, 255, 0.5)'}}/>
      <List>
        <ListItemButton onClick={() => {navigate(`/style`); setValue('style');}}><ListItemCustom text={{text: 'Farbstil ändern'}}><Palette sx={{color: 'white'}} /></ListItemCustom></ListItemButton>
        <ListItemButton onClick={() => {navigate(`/settings`); setValue('settings');}}><ListItemCustom text={{text: 'Einstellungen'}}><SettingsIcon sx={{color: 'white'}} /></ListItemCustom></ListItemButton>
      </List>
    </Box>
  );

  const [anchorEl, setAnchorEl] = useState(null);
  const open2 = Boolean(anchorEl);
  const handleClick = (event) => {
    setAnchorEl(event.currentTarget);
  };
  const handleClose = (e) => {
    setAnchorEl(null);
  };

  const handleLogout = async () => {
    try {
      await logOut()
      navigate(`/`)
    } catch (error) {
      console.log(error.message)
    }
  }

  function handleNavigate(to){
    return <Navigate to={to}/>
  }

  const handlePopupClose = () => {
    setOpenEventPopup(false)
  }

  const handleOpenEventPopup = () => {
    setOpenEventPopup(true)
  }

  const callBack = (name) => {
    setValue(name)
  }

  function stringAvatar(name) {
  return {
    sx: {
      bgcolor: '#fff',
    },
    children: `${name.split(' ')[0][0]}${name.split(' ')[1][0]}`,
  };
}

  return (
    <>

      <FRequestsDialog></FRequestsDialog>
      <WhatsNew></WhatsNew>

      {/* <ClickAwayListener onClickAway={handlePopupClose}>
          <EventPopup open={openEventPopup} onTrigger={() => setOpenEventPopup(false)} senderName={eventSenderName} eventDate={eventDate} inviteText={eventText} eventId={eventId != null ? eventId : '4NMD0tUW93XjV9ITOYYZ' }>{openEventPopup}</EventPopup>
      </ClickAwayListener> */}

      {/*   */}
      <Container sx={value != 'map' ? value === 'stats' || 'friends' ? {p: 0 } : {zIndex: '5000000'} : {p: 0}}>  

      {user ? 
      <Box sx={value == 'map' ? {zIndex: '4', borderBottom: '1px solid gray', bgcolor: 'background.paper'} : {zIndex: '4', backdropFilter: 'blur(15px)'}} position={'fixed'} left={0} right={0} display={'flex'} alignItems={'center'} justifyContent={'space-between'}>

        {/* {value === 'tracker' && (
          <img src={"./smokeTop.png"} style={{padding: 0, margin: 0, opacity: 0.3,left: 0, position: 'absolute', top: 0, width: '100%', pointerEvents: 'none'}}/>
        )} */}
        
        <Button sx={{color:'white', px: 0 ,py: 3, ":focus": {outline: 'none'}, ":hover": {bgcolor: 'inherit'}}} onClick={toggleDrawer(true)}>
          <Badge badgeContent={fRequests + newInvites} color="primary">
            <MenuIcon/>
          </Badge>
        </Button>
        {/* <Typography variant='h4'>{topText}</Typography> */}
        <Drawer sx={{backdropFilter: "blur(2px)"}} elevation={0} open={open} onClose={toggleDrawer(false)}>
          {DrawerList}
        </Drawer>
        <Chip avatar={<Avatar src={typeof user.photoURL === 'undefined' ? './avatarPlaceholder.png' : user.photoURL}/>} variant='outlined' onClick={handleClick} label={user.displayName} sx={{zIndex: '10', m: 3 , maxWidth: 210, textWrap: 'nowrap', ":focus": {outline: 'none'}}} />
        
        <Menu
          anchorEl={anchorEl}
          id="account-menu"
          open={open2}
          onClose={handleClose}
          onClick={handleClose}
          slotProps={{
            paper: {
              elevation: 0,
              sx: {
                overflow: 'visible',
                filter: 'drop-shadow(0px 2px 8px rgba(0,0,0,0.32))',
                mt: 1.5,
                '& .MuiAvatar-root': {
                  width: 32,
                  height: 32,
                  ml: -0.5,
                  mr: 1,
                },
                '&::before': {
                  content: '""',
                  display: 'block',
                  position: 'absolute',
                  top: 0,
                  right: 14,
                  width: 10,
                  height: 10,
                  transform: 'translateY(-50%) rotate(45deg)',
                  zIndex: 0,
                },
                '& .MuiList-root': {
                  color: 'white'
                },
              },
            },
          }}
          transformOrigin={{ horizontal: 'right', vertical: 'top' }}
          anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
        >

          <MenuItem onClick={() => {navigate(`/collectables`); setValue('collectables')}}>
            <ListItemIcon>
              <img src="./currencyIcon.svg" width={'24px'} alt="" />
            </ListItemIcon>
            SmokeShop
          </MenuItem>
          <MenuItem onClick={() => {navigate(`/inventory`); setValue('inventory')}}>
            <ListItemIcon>
              <Work sx={{color: 'white'}} fontSize="small" />
            </ListItemIcon>
            Smokeventar
          </MenuItem>
          <Divider />
          <MenuItem onClick={() => {navigate(`/profile`); setValue('profile')}}>
            <ListItemIcon>
              <AccountCircle sx={{color: 'white'}} fontSize="small" />
            </ListItemIcon>
            Profil
          </MenuItem>
          <MenuItem onClick={() => {navigate(`/settings`); setValue('settings')}}>
            <ListItemIcon>
              <SettingsIcon sx={{color: 'white'}} fontSize="small" />
            </ListItemIcon>
            Einstellungen
          </MenuItem>
          <MenuItem onClick={handleLogout}>
            <ListItemIcon>
              <Logout sx={{color: 'white'}} fontSize="small" />
            </ListItemIcon>
            Abmelden
          </MenuItem>
        </Menu>
      </Box> :
      <></>}

        <Routes>
          <Route path='/' element={<Login/>}/>
          <Route path='/login' element={<Login/>}/>
          <Route path='/signup' element={<SignUp/>}/>

          
          {/* Einkommentieren um Paywall zu aktivieren // folgenden Block auskommentieren! */}
          {/* <Route path='/tracker' element={<ProtectedRoute><Counter/></ProtectedRoute>}/>
          <Route path='/stats' element={<ProtectedRoute><Paywall><Stats displayName={'Stats'}/></Paywall></ProtectedRoute>}/>
          <Route path='/friends' element={<ProtectedRoute><Paywall><Friends displayName={'Friends'}/></Paywall></ProtectedRoute>}/>
          <Route path='/map' element={<ProtectedRoute><Paywall><Map displayName={'Map'}/></Paywall></ProtectedRoute>}/>
          <Route path='/about' element={<ProtectedRoute><About/></ProtectedRoute>}/>
          <Route path='/settings' element={<ProtectedRoute><Settings/></ProtectedRoute>}/> */}

          <Route path='/tracker' element={<ProtectedRoute><Counter callback={callBack}/></ProtectedRoute>}/>
          <Route path='/stats' element={<ProtectedRoute><Stats displayName={'Stats'}/></ProtectedRoute>}/>
          <Route path='/friends' element={<ProtectedRoute><Friends displayName={'Friends'}/></ProtectedRoute>}/>
          <Route path='/map' element={<ProtectedRoute><Map callback={callBack} displayName={'Map'}/></ProtectedRoute>}/>
          <Route path='/style' element={<ProtectedRoute><Style/></ProtectedRoute>}/>
          <Route path='/settings' element={<ProtectedRoute><Settings callback={callBack}/></ProtectedRoute>}/>
          <Route path='/events' element={<ProtectedRoute><Events/></ProtectedRoute>}/>
          <Route path='/support' element={<ProtectedRoute><Support/></ProtectedRoute>}/>
          <Route path='/collectables' element={<ProtectedRoute><Collectables/></ProtectedRoute>}/>
          <Route path='/inventory' element={<ProtectedRoute><Inventory/></ProtectedRoute>}/>
          <Route path='/profile' element={<ProtectedRoute><ProfilePage/></ProtectedRoute>}/>
          <Route path='/pet' element={<ProtectedRoute><PetMain/></ProtectedRoute>}/>
          <Route path='/petwardrobe' element={<ProtectedRoute><PetCustomization/></ProtectedRoute>}/>
          <Route path='/quests' element={<ProtectedRoute><Quests callback={callBack}/></ProtectedRoute>}/>

          {/* 404 Fallback Route */}
          <Route path="*" element={
            <Box height={'100vh'} display={'flex'} flexDirection={'column'} alignItems="center" justifyContent="center">
              <Typography variant='h3' textAlign={'center'}>404 <br/> Seite nicht Gefunden</Typography>
            </Box>
            }/>
        </Routes>

        {user ? 
        <Box sx={{position:'fixed', bottom: 13, left: 10, right: 10, zIndex: '2'}}>
          <BottomNavigation
            sx={{color: '#767676', borderRadius: 100, height: 50,  boxShadow: '0px 5px 10px rgba(0, 0, 0, 0.5)', justifyContent: 'center', alignItems: 'center'}}
            value={value}
            onChange={handleChange}
            display={'flex'} justify-content={'space-between'}>
            <BottomNavigationAction sx={{color: '#767676', ":focus": {outline: 'none'}, borderRadius: 100}} value={'friends'} label={'Freunde'} icon={<Badge invisible={value === 'friends'} variant='dot' badgeContent={friendChat.newMessages.length} color='secondary' onClick={() => {console.log(friendChat.newMessages)}}><Group /></Badge>} />
            <BottomNavigationAction sx={{color: '#767676', ":focus": {outline: 'none'}, borderRadius: 100}} value={'tracker'} label={'Tracker'} icon={<Home />} />
            <BottomNavigationAction sx={{color: '#767676', ":focus": {outline: 'none'}, borderRadius: 100}} value={'stats'} label={'Stats'} icon={<BarChart />} />
            <BottomNavigationAction sx={{color: '#767676', ":focus": {outline: 'none'}, borderRadius: 100}} value={'map'} label={'Karte'} icon={<LocationOn />} />
          </BottomNavigation> 
        </Box> :
        <></>}
      </Container>
      
    </>
  )
}

export default App;